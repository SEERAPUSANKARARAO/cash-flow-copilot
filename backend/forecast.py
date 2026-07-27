"""Cash-flow projection engine — the deterministic core.

Pipeline:
  1. Learn a per-customer payment-delay model from paid-invoice history
     (median + empirical-Bayes shrinkage toward a global prior — see stats.py).
  2. Project a daily balance over the horizon, with three scenarios:
       expected — full collection at each customer's learned timing
       best     — arrivals pulled EARLIER by one std (customers pay ahead)
       worst    — arrivals pushed LATER by one std AND haircut by collection risk
     The best/worst envelope is the confidence band, derived from real per-customer
     variance, not a flat guess.
  3. Quantify at-risk receivables (Σ amount × P(not collected)).
  4. Find the minimal set of receivables to chase to avert the shortfall.

Pure and deterministic: no I/O, no clock, no globals — so it is fully unit-testable
and the demo story is identical every run. All money is Decimal (see money.py).
"""

from datetime import date, timedelta

from models import BusinessData, ForecastOptions
from money import ZERO, money, to_float
from stats import BAND_Z, DelayModel, fit_delay_models, prob_collect

CHASE_DAYS = 5  # assumed days-to-cash when a receivable is actively chased


def _d(iso: str) -> date:
    return date.fromisoformat(iso)


def days_between(a: str, b: str) -> int:
    return (_d(b) - _d(a)).days


def add_days(iso: str, n: int) -> str:
    return (_d(iso) + timedelta(days=n)).isoformat()


def _delay_samples(invoices) -> dict[str, list[float]]:
    """{customer: [observed delay in days, ...]} from paid invoices."""
    samples: dict[str, list[float]] = {}
    for inv in invoices:
        if inv.status == "paid" and inv.paidDate:
            delay = max(0, days_between(inv.dueDate, inv.paidDate))
            samples.setdefault(inv.customer, []).append(float(delay))
    return samples


def learn_delays(invoices, prior_mean: float, prior_std: float) -> dict[str, DelayModel]:
    """Fit the shrunk per-customer delay model from paid history."""
    return fit_delay_models(_delay_samples(invoices), prior_mean, prior_std)


def compute_forecast(data: BusinessData, options: ForecastOptions) -> dict:
    as_of, horizon = data.asOf, data.horizonDays
    opening, buffer = money(data.openingBalance), money(data.safetyBuffer)
    prior_mean = float(data.paymentDelayDays)
    prior_std = float(data.paymentDelaySpreadDays)
    unpaid = [i for i in data.invoices if i.status != "paid"]
    learned = learn_delays(data.invoices, prior_mean, prior_std)

    def delay_mean(inv) -> float:
        m = learned.get(inv.customer)
        return m.mean if m else prior_mean

    def delay_std(inv) -> float:
        m = learned.get(inv.customer)
        return m.std if m else prior_std

    def days_overdue(inv) -> int:
        return max(0, days_between(inv.dueDate, as_of))

    def arrival(inv, shift_days: float) -> str:
        """Expected pay date = max(due, today) + learned delay (+ optional std shift)."""
        base = inv.dueDate if _d(inv.dueDate) > _d(as_of) else as_of
        return add_days(base, max(0, round(delay_mean(inv) + shift_days)))

    def in_window(iso: str) -> bool:
        return _d(iso) >= _d(as_of) and days_between(as_of, iso) <= horizon

    def outflow_map(opts):
        m: dict = {}
        for e in data.expenses:
            if opts.deferNonEssential and not e.essential:
                continue
            if in_window(e.date):
                m[e.date] = m.get(e.date, ZERO) + money(e.amount)
        return m

    def inflow_map(scenario: str, opts, rec_ids):
        """scenario ∈ {expected, best, worst}. Chased invoices land at CHASE_DAYS."""
        m: dict = {}
        for inv in unpaid:
            amt = money(inv.amount)
            if opts.chaseRecommended and inv.id in rec_ids:
                ed = add_days(as_of, CHASE_DAYS)
            else:
                std = delay_std(inv)
                shift = 0.0 if scenario == "expected" else (
                    -BAND_Z * std if scenario == "best" else BAND_Z * std
                )
                ed = arrival(inv, shift)
                if scenario == "worst":  # risk-adjust: some of it may never arrive
                    amt = amt * money(prob_collect(days_overdue(inv)))
            if in_window(ed):
                m[ed] = m.get(ed, ZERO) + amt
        return m

    def project(in_map, out_map):
        bal = opening
        mn, mn_date = opening, as_of
        tin = tout = ZERO
        pts = []
        for dnum in range(horizon + 1):
            dt = add_days(as_of, dnum)
            inf, outf = in_map.get(dt, ZERO), out_map.get(dt, ZERO)
            bal += inf - outf
            tin += inf
            tout += outf
            if bal < mn:
                mn, mn_date = bal, dt
            pts.append({"date": dt, "balance": bal, "inflow": inf, "outflow": outf})
        return {"pts": pts, "min": mn, "minDate": mn_date, "totalIn": tin, "totalOut": tout, "ending": bal}

    # 1) recommendation from the BASE case (no what-if) so it's stable across toggles
    base = project(inflow_map("expected", ForecastOptions(), set()), outflow_map(ForecastOptions()))
    base_short = {"date": base["minDate"], "amount": buffer - base["min"]} if base["min"] < buffer else None

    ranked_raw = sorted(
        [
            {"inv": inv, "expectedDate": arrival(inv, 0), "daysLate": days_overdue(inv)}
            for inv in unpaid
        ],
        key=lambda r: (-r["daysLate"], -r["inv"].amount),
    )

    avert, brought = set(), ZERO
    if base_short:
        for c in [r for r in ranked_raw if _d(r["expectedDate"]) >= _d(base_short["date"])]:
            if brought >= base_short["amount"]:
                break
            avert.add(c["inv"].id)
            brought += money(c["inv"].amount)

    # 2) displayed projections WITH options: expected line + best/worst band
    out = outflow_map(options)
    pe = project(inflow_map("expected", options, avert), out)
    pb = project(inflow_map("best", options, avert), out)
    pw = project(inflow_map("worst", options, avert), out)

    points = [
        {
            "date": p["date"],
            "balance": to_float(p["balance"]),
            "balanceBest": to_float(pb["pts"][i]["balance"]),
            "balanceWorst": to_float(pw["pts"][i]["balance"]),
            "band": [to_float(pw["pts"][i]["balance"]), to_float(pb["pts"][i]["balance"])],
            "inflow": to_float(p["inflow"]),
            "outflow": to_float(p["outflow"]),
        }
        for i, p in enumerate(pe["pts"])
    ]

    min_bal, min_date = pe["min"], pe["minDate"]
    shortfall = {"date": min_date, "amount": to_float(buffer - min_bal)} if min_bal < buffer else None

    overdue = sum((money(i.amount) for i in unpaid if i.status == "overdue"), ZERO)
    outstanding = sum((money(i.amount) for i in unpaid if i.status == "outstanding"), ZERO)
    receivables = overdue + outstanding
    at_risk = sum(
        (money(i.amount) * money(1.0 - prob_collect(days_overdue(i))) for i in unpaid), ZERO
    )
    collection_rate = (
        float(1.0 - (to_float(at_risk) / to_float(receivables))) if receivables > ZERO else 1.0
    )

    total_inv = sum((money(i.amount) for i in data.invoices), ZERO) or money(1)
    # AR turnover proxy annualised to a 90-day window (documented approximation).
    dso = round(float(receivables / total_inv) * 90)

    ranked = [
        {
            **r["inv"].model_dump(),
            "expectedDate": r["expectedDate"],
            "daysLate": r["daysLate"],
            "learnedDelay": round(learned[r["inv"].customer].mean)
            if r["inv"].customer in learned
            else None,
            "collectProb": round(prob_collect(r["daysLate"]), 3),
            "recommended": r["inv"].status == "overdue" or r["inv"].id in avert,
            "avertsShortfall": r["inv"].id in avert,
        }
        for r in ranked_raw
    ]

    learned_list = sorted(
        [
            {"customer": c, "avgDelayDays": round(m.mean), "stdDays": round(m.std), "samples": m.samples}
            for c, m in learned.items()
        ],
        key=lambda x: -x["avgDelayDays"],
    )

    return {
        "points": points,
        "openingBalance": to_float(opening),
        "safetyBuffer": to_float(buffer),
        "horizonDays": horizon,
        "paymentDelayDays": data.paymentDelayDays,
        "asOf": as_of,
        "minBalance": to_float(min_bal),
        "minBalanceDate": min_date,
        "endingBalance": to_float(pe["ending"]),
        "totalInflow": to_float(pe["totalIn"]),
        "totalOutflow": to_float(pe["totalOut"]),
        "shortfall": shortfall,
        "outstandingTotal": to_float(outstanding),
        "overdueTotal": to_float(overdue),
        "atRiskAmount": to_float(at_risk),
        "collectionRate": round(collection_rate, 3),
        "dso": dso,
        "rankedInvoices": ranked,
        "recommendedChase": {
            "invoiceIds": list(avert),
            "broughtForward": to_float(brought),
            "avertsShortfall": (brought >= base_short["amount"]) if base_short else False,
        },
        "learnedDelays": learned_list,
        "options": options.model_dump(),
    }
