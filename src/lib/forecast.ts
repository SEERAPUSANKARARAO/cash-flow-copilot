import type { BusinessData, ForecastOptions, Invoice } from "./types";

// Pure cash-flow projection engine — no I/O, deterministic. The analytical heart
// of the product:
//  1. LEARNS each customer's real payment delay from paid-invoice history
//     (falls back to a global default for customers with no history).
//  2. Projects a daily balance and finds the crunch (min below the safety buffer).
//  3. Produces best/expected/worst confidence bands from a delay spread.
//  4. Supports "what-if" levers (chase recommended invoices / defer non-essentials).
//  5. Works out the minimal set of receivables to chase to avert the shortfall.

const DAY_MS = 86_400_000;
const CHASE_DAYS = 5; // how soon a chased invoice is assumed to land

function toMs(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}
function toIso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}
function addDays(iso: string, days: number): string {
  return toIso(toMs(iso) + days * DAY_MS);
}
function daysBetween(fromIso: string, toIsoStr: string): number {
  return Math.round((toMs(toIsoStr) - toMs(fromIso)) / DAY_MS);
}

export interface ForecastPoint {
  date: string;
  balance: number; // expected
  balanceBest: number; // optimistic (customers pay sooner)
  balanceWorst: number; // pessimistic (customers pay later)
  band: [number, number]; // [worst, best] — for the shaded uncertainty area
  inflow: number;
  outflow: number;
}

export interface RankedInvoice extends Invoice {
  expectedDate: string;
  daysLate: number; // days past due at asOf (0 if not yet due)
  learnedDelay: number | null; // learned avg delay for this customer (days), null if none
  recommended: boolean;
  avertsShortfall: boolean;
}

export interface LearnedDelay {
  customer: string;
  avgDelayDays: number;
  samples: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  openingBalance: number;
  safetyBuffer: number;
  horizonDays: number;
  paymentDelayDays: number;
  asOf: string;
  minBalance: number;
  minBalanceDate: string;
  endingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  shortfall: { date: string; amount: number } | null;
  outstandingTotal: number;
  overdueTotal: number;
  dso: number;
  rankedInvoices: RankedInvoice[];
  recommendedChase: {
    invoiceIds: string[];
    broughtForward: number;
    avertsShortfall: boolean;
  };
  learnedDelays: LearnedDelay[];
  options: ForecastOptions;
}

/** Average payment delay per customer, learned from paid invoices. */
function learnDelays(
  invoices: Invoice[],
): Map<string, { avg: number; samples: number }> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const inv of invoices) {
    if (inv.status === "paid" && inv.paidDate) {
      const delay = Math.max(0, daysBetween(inv.dueDate, inv.paidDate));
      const cur = acc.get(inv.customer) ?? { sum: 0, n: 0 };
      cur.sum += delay;
      cur.n += 1;
      acc.set(inv.customer, cur);
    }
  }
  const out = new Map<string, { avg: number; samples: number }>();
  for (const [c, v] of acc) out.set(c, { avg: Math.round(v.sum / v.n), samples: v.n });
  return out;
}

export function computeForecast(
  data: BusinessData,
  options: ForecastOptions = {},
): ForecastResult {
  const { asOf, horizonDays, openingBalance, safetyBuffer } = data;
  const unpaid = data.invoices.filter((i) => i.status !== "paid");
  const learned = learnDelays(data.invoices);

  const delayFor = (inv: Invoice) =>
    learned.get(inv.customer)?.avg ?? data.paymentDelayDays;

  // Expected pay date, optionally shifted by `extra` days (for confidence bands).
  const expDate = (inv: Invoice, extra = 0) => {
    const base = toMs(inv.dueDate) > toMs(asOf) ? inv.dueDate : asOf;
    return addDays(base, Math.max(0, delayFor(inv) + extra));
  };

  const inWindow = (iso: string) =>
    toMs(iso) >= toMs(asOf) && daysBetween(asOf, iso) <= horizonDays;

  const outflowMap = (opts: ForecastOptions) => {
    const m = new Map<string, number>();
    for (const e of data.expenses) {
      if (opts.deferNonEssential && !e.essential) continue; // deferred out of window
      if (inWindow(e.date)) m.set(e.date, (m.get(e.date) ?? 0) + e.amount);
    }
    return m;
  };

  const inflowMap = (extra: number, opts: ForecastOptions, recIds: Set<string>) => {
    const m = new Map<string, number>();
    for (const inv of unpaid) {
      const ed =
        opts.chaseRecommended && recIds.has(inv.id)
          ? addDays(asOf, CHASE_DAYS)
          : expDate(inv, extra);
      if (inWindow(ed)) m.set(ed, (m.get(ed) ?? 0) + inv.amount);
    }
    return m;
  };

  const project = (inMap: Map<string, number>, outMap: Map<string, number>) => {
    let balance = openingBalance;
    let min = openingBalance;
    let minDate = asOf;
    let totalIn = 0;
    let totalOut = 0;
    const pts: { date: string; balance: number; inflow: number; outflow: number }[] = [];
    for (let d = 0; d <= horizonDays; d++) {
      const date = addDays(asOf, d);
      const inflow = inMap.get(date) ?? 0;
      const outflow = outMap.get(date) ?? 0;
      balance += inflow - outflow;
      totalIn += inflow;
      totalOut += outflow;
      if (balance < min) {
        min = balance;
        minDate = date;
      }
      pts.push({ date, balance, inflow, outflow });
    }
    return { pts, min, minDate, totalIn, totalOut, ending: balance };
  };

  // 1) Recommendation is derived from the BASE case (no what-if) so it stays
  //    stable while the user toggles levers.
  const baseProj = project(inflowMap(0, {}, new Set()), outflowMap({}));
  const baseShortfall =
    baseProj.min < safetyBuffer
      ? { date: baseProj.minDate, amount: safetyBuffer - baseProj.min }
      : null;

  const rankedRaw = unpaid
    .map((inv) => ({
      inv,
      expectedDate: expDate(inv, 0),
      daysLate: Math.max(0, daysBetween(inv.dueDate, asOf)),
    }))
    .sort((a, b) => b.daysLate - a.daysLate || b.inv.amount - a.inv.amount);

  const avertSet = new Set<string>();
  let broughtForward = 0;
  if (baseShortfall) {
    const candidates = rankedRaw.filter(
      (r) => toMs(r.expectedDate) >= toMs(baseShortfall.date),
    );
    for (const c of candidates) {
      if (broughtForward >= baseShortfall.amount) break;
      avertSet.add(c.inv.id);
      broughtForward += c.inv.amount;
    }
  }

  // 2) Displayed projections WITH the what-if options: expected + band.
  const out = outflowMap(options);
  const projExp = project(inflowMap(0, options, avertSet), out);
  const projBest = project(inflowMap(-data.paymentDelaySpreadDays, options, avertSet), out);
  const projWorst = project(inflowMap(+data.paymentDelaySpreadDays, options, avertSet), out);

  const points: ForecastPoint[] = projExp.pts.map((p, i) => ({
    date: p.date,
    balance: p.balance,
    balanceBest: projBest.pts[i].balance,
    balanceWorst: projWorst.pts[i].balance,
    band: [projWorst.pts[i].balance, projBest.pts[i].balance],
    inflow: p.inflow,
    outflow: p.outflow,
  }));

  const minBalance = projExp.min;
  const minBalanceDate = projExp.minDate;
  const shortfall =
    minBalance < safetyBuffer
      ? { date: minBalanceDate, amount: safetyBuffer - minBalance }
      : null;

  const overdueTotal = unpaid
    .filter((i) => i.status === "overdue")
    .reduce((s, i) => s + i.amount, 0);
  const outstandingTotal = unpaid
    .filter((i) => i.status === "outstanding")
    .reduce((s, i) => s + i.amount, 0);
  const totalInvoiced = data.invoices.reduce((s, i) => s + i.amount, 0) || 1;
  const dso = Math.round(((overdueTotal + outstandingTotal) / totalInvoiced) * 90);

  const rankedInvoices: RankedInvoice[] = rankedRaw.map((r) => ({
    ...r.inv,
    expectedDate: r.expectedDate,
    daysLate: r.daysLate,
    learnedDelay: learned.get(r.inv.customer)?.avg ?? null,
    recommended: r.inv.status === "overdue" || avertSet.has(r.inv.id),
    avertsShortfall: avertSet.has(r.inv.id),
  }));

  const learnedDelays: LearnedDelay[] = [...learned.entries()]
    .map(([customer, v]) => ({ customer, avgDelayDays: v.avg, samples: v.samples }))
    .sort((a, b) => b.avgDelayDays - a.avgDelayDays);

  return {
    points,
    openingBalance,
    safetyBuffer,
    horizonDays,
    paymentDelayDays: data.paymentDelayDays,
    asOf,
    minBalance,
    minBalanceDate,
    endingBalance: projExp.ending,
    totalInflow: projExp.totalIn,
    totalOutflow: projExp.totalOut,
    shortfall,
    outstandingTotal,
    overdueTotal,
    dso,
    rankedInvoices,
    recommendedChase: {
      invoiceIds: [...avertSet],
      broughtForward,
      avertsShortfall: baseShortfall ? broughtForward >= baseShortfall.amount : false,
    },
    learnedDelays,
    options,
  };
}
