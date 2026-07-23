import type { BusinessData, Invoice } from "./types";

// Pure cash-flow projection engine — no I/O, deterministic. This is the
// analytical heart of the product: it turns invoices + expenses into a daily
// balance projection, finds the crunch, and works out which receivables to
// chase to avert it. The AI layer explains and acts on what this produces.

const DAY_MS = 86_400_000;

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
  balance: number;
  inflow: number;
  outflow: number;
}

export interface RankedInvoice extends Invoice {
  expectedDate: string;
  daysLate: number; // days past due at asOf (0 if not yet due)
  recommended: boolean; // worth chasing now
  avertsShortfall: boolean; // part of the minimal set that closes the gap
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
  // How far the low point sits below the safety buffer (0 if safe).
  shortfall: { date: string; amount: number } | null;
  outstandingTotal: number;
  overdueTotal: number;
  dso: number; // days sales outstanding (approx, 90-day sales period)
  rankedInvoices: RankedInvoice[];
  recommendedChase: {
    invoiceIds: string[];
    broughtForward: number;
    avertsShortfall: boolean;
  };
}

/** When we expect an unpaid invoice to actually land in the bank. */
function expectedPayDate(inv: Invoice, data: BusinessData): string {
  const base = toMs(inv.dueDate) > toMs(data.asOf) ? inv.dueDate : data.asOf;
  return addDays(base, data.paymentDelayDays);
}

export function computeForecast(data: BusinessData): ForecastResult {
  const { asOf, horizonDays, openingBalance, safetyBuffer } = data;

  const unpaid = data.invoices.filter((i) => i.status !== "paid");

  // Bucket dated cash events into the horizon window.
  const inflowByDate = new Map<string, number>();
  const outflowByDate = new Map<string, number>();

  for (const inv of unpaid) {
    const ed = expectedPayDate(inv, data);
    if (toMs(ed) >= toMs(asOf) && daysBetween(asOf, ed) <= horizonDays) {
      inflowByDate.set(ed, (inflowByDate.get(ed) ?? 0) + inv.amount);
    }
  }
  for (const exp of data.expenses) {
    if (toMs(exp.date) >= toMs(asOf) && daysBetween(asOf, exp.date) <= horizonDays) {
      outflowByDate.set(exp.date, (outflowByDate.get(exp.date) ?? 0) + exp.amount);
    }
  }

  // Walk the horizon day by day, accumulating the running balance.
  const points: ForecastPoint[] = [];
  let balance = openingBalance;
  let minBalance = openingBalance;
  let minBalanceDate = asOf;
  let totalInflow = 0;
  let totalOutflow = 0;

  for (let d = 0; d <= horizonDays; d++) {
    const date = addDays(asOf, d);
    const inflow = inflowByDate.get(date) ?? 0;
    const outflow = outflowByDate.get(date) ?? 0;
    balance += inflow - outflow;
    totalInflow += inflow;
    totalOutflow += outflow;
    if (balance < minBalance) {
      minBalance = balance;
      minBalanceDate = date;
    }
    points.push({ date, balance, inflow, outflow });
  }

  const shortfall =
    minBalance < safetyBuffer
      ? { date: minBalanceDate, amount: safetyBuffer - minBalance }
      : null;

  // Portfolio KPIs.
  const overdueTotal = unpaid
    .filter((i) => i.status === "overdue")
    .reduce((s, i) => s + i.amount, 0);
  const outstandingTotal = unpaid
    .filter((i) => i.status === "outstanding")
    .reduce((s, i) => s + i.amount, 0);
  const totalInvoiced = data.invoices.reduce((s, i) => s + i.amount, 0) || 1;
  const dso = Math.round(((overdueTotal + outstandingTotal) / totalInvoiced) * 90);

  // Which receivables to chase. To close a shortfall on date D we must pull
  // forward at least `shortfall.amount` of money currently expected on/after D.
  // Rank overdue first (most collectible + already late), then by size.
  const rankedRaw = unpaid
    .map((inv) => ({
      inv,
      expectedDate: expectedPayDate(inv, data),
      daysLate: Math.max(0, daysBetween(inv.dueDate, asOf)),
    }))
    .sort(
      (a, b) => b.daysLate - a.daysLate || b.inv.amount - a.inv.amount,
    );

  const avertSet = new Set<string>();
  let broughtForward = 0;
  if (shortfall) {
    const candidates = rankedRaw.filter(
      (r) => toMs(r.expectedDate) >= toMs(shortfall.date),
    );
    for (const c of candidates) {
      if (broughtForward >= shortfall.amount) break;
      avertSet.add(c.inv.id);
      broughtForward += c.inv.amount;
    }
  }

  const rankedInvoices: RankedInvoice[] = rankedRaw.map((r) => ({
    ...r.inv,
    expectedDate: r.expectedDate,
    daysLate: r.daysLate,
    // Recommend chasing anything overdue, plus the shortfall-averting set.
    recommended: r.inv.status === "overdue" || avertSet.has(r.inv.id),
    avertsShortfall: avertSet.has(r.inv.id),
  }));

  return {
    points,
    openingBalance,
    safetyBuffer,
    horizonDays,
    paymentDelayDays: data.paymentDelayDays,
    asOf,
    minBalance,
    minBalanceDate,
    endingBalance: balance,
    totalInflow,
    totalOutflow,
    shortfall,
    outstandingTotal,
    overdueTotal,
    dso,
    rankedInvoices,
    recommendedChase: {
      invoiceIds: [...avertSet],
      broughtForward,
      avertsShortfall: shortfall ? broughtForward >= shortfall.amount : false,
    },
  };
}
