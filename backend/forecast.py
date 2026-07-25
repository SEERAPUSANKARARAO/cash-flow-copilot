"""Pure cash-flow projection engine (Python port of the TypeScript engine).

Learns each customer's payment delay from paid-invoice history, projects a daily
balance with best/expected/worst confidence bands, supports what-if options, and
finds the minimal set of receivables to chase to avert the shortfall.
"""

from datetime import date, timedelta

from models import BusinessData, ForecastOptions

CHASE_DAYS = 5


def _d(iso: str) -> date:
    return date.fromisoformat(iso)


def days_between(a: str, b: str) -> int:
    return (_d(b) - _d(a)).days


def add_days(iso: str, n: int) -> str:
    return (_d(iso) + timedelta(days=n)).isoformat()


def learn_delays(invoices):
    """Average payment delay per customer, learned from paid invoices."""
    acc = {}
    for inv in invoices:
        if inv.status == "paid" and inv.paidDate:
            delay = max(0, days_between(inv.dueDate, inv.paidDate))
            a = acc.setdefault(inv.customer, [0, 0])
            a[0] += delay
            a[1] += 1
    return {c: {"avg": round(s / n), "samples": n} for c, (s, n) in acc.items()}


def compute_forecast(data: BusinessData, options: ForecastOptions) -> dict:
    as_of, horizon = data.asOf, data.horizonDays
    opening, buffer = data.openingBalance, data.safetyBuffer
    unpaid = [i for i in data.invoices if i.status != "paid"]
    learned = learn_delays(data.invoices)

    def delay_for(inv):
        rec = learned.get(inv.customer)
        return rec["avg"] if rec else data.paymentDelayDays

    def exp_date(inv, extra=0):
        base = inv.dueDate if _d(inv.dueDate) > _d(as_of) else as_of
        return add_days(base, max(0, delay_for(inv) + extra))

    def in_window(iso):
        return _d(iso) >= _d(as_of) and days_between(as_of, iso) <= horizon

    def outflow_map(opts):
        m = {}
        for e in data.expenses:
            if opts.deferNonEssential and not e.essential:
                continue
            if in_window(e.date):
                m[e.date] = m.get(e.date, 0) + e.amount
        return m

    def inflow_map(extra, opts, rec_ids):
        m = {}
        for inv in unpaid:
            ed = (
                add_days(as_of, CHASE_DAYS)
                if (opts.chaseRecommended and inv.id in rec_ids)
                else exp_date(inv, extra)
            )
            if in_window(ed):
                m[ed] = m.get(ed, 0) + inv.amount
        return m

    def project(in_map, out_map):
        bal = opening
        mn, mn_date = opening, as_of
        tin = tout = 0
        pts = []
        for dnum in range(horizon + 1):
            dt = add_days(as_of, dnum)
            inf, outf = in_map.get(dt, 0), out_map.get(dt, 0)
            bal += inf - outf
            tin += inf
            tout += outf
            if bal < mn:
                mn, mn_date = bal, dt
            pts.append({"date": dt, "balance": bal, "inflow": inf, "outflow": outf})
        return {"pts": pts, "min": mn, "minDate": mn_date, "totalIn": tin, "totalOut": tout, "ending": bal}

    # 1) recommendation from the BASE case (no what-if) — stays stable across toggles
    base = project(inflow_map(0, ForecastOptions(), set()), outflow_map(ForecastOptions()))
    base_short = {"date": base["minDate"], "amount": buffer - base["min"]} if base["min"] < buffer else None

    ranked_raw = sorted(
        [
            {"inv": inv, "expectedDate": exp_date(inv, 0), "daysLate": max(0, days_between(inv.dueDate, as_of))}
            for inv in unpaid
        ],
        key=lambda r: (-r["daysLate"], -r["inv"].amount),
    )

    avert, brought = set(), 0
    if base_short:
        for c in [r for r in ranked_raw if _d(r["expectedDate"]) >= _d(base_short["date"])]:
            if brought >= base_short["amount"]:
                break
            avert.add(c["inv"].id)
            brought += c["inv"].amount

    # 2) displayed projections WITH options: expected + best/worst band
    out = outflow_map(options)
    pe = project(inflow_map(0, options, avert), out)
    pb = project(inflow_map(-data.paymentDelaySpreadDays, options, avert), out)
    pw = project(inflow_map(data.paymentDelaySpreadDays, options, avert), out)

    points = [
        {
            "date": p["date"],
            "balance": p["balance"],
            "balanceBest": pb["pts"][i]["balance"],
            "balanceWorst": pw["pts"][i]["balance"],
            "band": [pw["pts"][i]["balance"], pb["pts"][i]["balance"]],
            "inflow": p["inflow"],
            "outflow": p["outflow"],
        }
        for i, p in enumerate(pe["pts"])
    ]

    min_bal, min_date = pe["min"], pe["minDate"]
    shortfall = {"date": min_date, "amount": buffer - min_bal} if min_bal < buffer else None

    overdue = sum(i.amount for i in unpaid if i.status == "overdue")
    outstanding = sum(i.amount for i in unpaid if i.status == "outstanding")
    total_inv = sum(i.amount for i in data.invoices) or 1
    dso = round((overdue + outstanding) / total_inv * 90)

    ranked = [
        {
            **r["inv"].model_dump(),
            "expectedDate": r["expectedDate"],
            "daysLate": r["daysLate"],
            "learnedDelay": (learned.get(r["inv"].customer) or {}).get("avg"),
            "recommended": r["inv"].status == "overdue" or r["inv"].id in avert,
            "avertsShortfall": r["inv"].id in avert,
        }
        for r in ranked_raw
    ]

    learned_list = sorted(
        [{"customer": c, "avgDelayDays": v["avg"], "samples": v["samples"]} for c, v in learned.items()],
        key=lambda x: -x["avgDelayDays"],
    )

    return {
        "points": points,
        "openingBalance": opening,
        "safetyBuffer": buffer,
        "horizonDays": horizon,
        "paymentDelayDays": data.paymentDelayDays,
        "asOf": as_of,
        "minBalance": min_bal,
        "minBalanceDate": min_date,
        "endingBalance": pe["ending"],
        "totalInflow": pe["totalIn"],
        "totalOutflow": pe["totalOut"],
        "shortfall": shortfall,
        "outstandingTotal": outstanding,
        "overdueTotal": overdue,
        "dso": dso,
        "rankedInvoices": ranked,
        "recommendedChase": {
            "invoiceIds": list(avert),
            "broughtForward": brought,
            "avertsShortfall": (brought >= base_short["amount"]) if base_short else False,
        },
        "learnedDelays": learned_list,
        "options": options.model_dump(),
    }
