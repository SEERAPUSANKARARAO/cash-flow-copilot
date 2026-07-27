"""The forecast engine — golden demo story, invariants, edge cases, and what-if."""

import pytest

from data import seed_data
from forecast import add_days, compute_forecast, days_between
from models import ForecastOptions


@pytest.fixture
def base():
    return compute_forecast(seed_data, ForecastOptions())


# ---- date helpers ----
def test_date_helpers():
    assert days_between("2026-08-01", "2026-08-12") == 11
    assert add_days("2026-08-01", 11) == "2026-08-12"
    assert days_between("2026-08-12", "2026-08-01") == -11


# ---- golden demo story (must never regress; the deck/screens depend on it) ----
def test_golden_crunch(base):
    assert base["minBalance"] == -20000.0
    assert base["minBalanceDate"] == "2026-08-12"
    assert base["shortfall"] == {"date": "2026-08-12", "amount": 120000.0}


def test_golden_recommendation_is_vertex(base):
    rc = base["recommendedChase"]
    assert rc["invoiceIds"] == ["INV-1030"]  # Vertex Offices
    assert rc["broughtForward"] == 310000.0
    assert rc["avertsShortfall"] is True


def test_golden_receivables_and_dso(base):
    assert base["overdueTotal"] == 300000.0
    assert base["outstandingTotal"] == 705000.0
    assert base["dso"] == 41


# ---- structure / invariants ----
def test_points_span_the_horizon(base):
    assert len(base["points"]) == seed_data.horizonDays + 1
    assert base["points"][0]["date"] == seed_data.asOf


def test_band_brackets_the_expected_line(base):
    # worst <= expected <= best at EVERY day (see engine docstring for why).
    for p in base["points"]:
        assert p["balanceWorst"] <= p["balance"] + 1e-6
        assert p["balance"] <= p["balanceBest"] + 1e-6
        assert p["band"] == [p["balanceWorst"], p["balanceBest"]]


def test_deterministic(base):
    again = compute_forecast(seed_data, ForecastOptions())
    assert again["points"] == base["points"]
    assert again["minBalance"] == base["minBalance"]


def test_at_risk_within_bounds(base):
    receivables = base["overdueTotal"] + base["outstandingTotal"]
    assert 0 <= base["atRiskAmount"] <= receivables
    assert 0 < base["collectionRate"] <= 1


def test_learned_delays_expose_uncertainty(base):
    assert base["learnedDelays"], "should learn from paid history"
    for d in base["learnedDelays"]:
        assert d["samples"] >= 1
        assert d["stdDays"] >= 1
        assert d["avgDelayDays"] >= 0


# ---- what-if ----
def test_chasing_averts_the_shortfall():
    f = compute_forecast(seed_data, ForecastOptions(chaseRecommended=True))
    assert f["minBalance"] >= seed_data.safetyBuffer  # back above the safe line
    assert f["shortfall"] is None


def test_deferring_nonessential_helps_or_holds(base):
    f = compute_forecast(seed_data, ForecastOptions(deferNonEssential=True))
    assert f["minBalance"] >= base["minBalance"]  # deferring spend never hurts cash


def test_recommendation_is_stable_across_toggles(base):
    # The advice shouldn't flip just because the user toggled a what-if.
    toggled = compute_forecast(seed_data, ForecastOptions(deferNonEssential=True))
    assert toggled["recommendedChase"]["invoiceIds"] == base["recommendedChase"]["invoiceIds"]


# ---- edge cases ----
def test_no_invoices_no_crash():
    d = seed_data.model_copy(update={"invoices": []})
    f = compute_forecast(d, ForecastOptions())
    assert len(f["points"]) == d.horizonDays + 1
    assert f["learnedDelays"] == []
    assert f["overdueTotal"] == 0.0
    assert f["dso"] == 0


def test_no_expenses_stays_flat_or_rises():
    d = seed_data.model_copy(update={"expenses": []})
    f = compute_forecast(d, ForecastOptions())
    assert f["minBalance"] >= f["openingBalance"]  # only inflows, no outflows
    assert f["shortfall"] is None


def test_customer_without_history_uses_prior():
    # Marigold Studio has no paid invoices -> should fall back to the prior delay.
    f = compute_forecast(seed_data, ForecastOptions())
    marigold = [r for r in f["rankedInvoices"] if r["customer"] == "Marigold Studio"]
    assert marigold and marigold[0]["learnedDelay"] is None


def test_all_paid_means_nothing_to_forecast():
    invs = [i.model_copy(update={"status": "paid", "paidDate": "2026-07-01"}) for i in seed_data.invoices]
    d = seed_data.model_copy(update={"invoices": invs})
    f = compute_forecast(d, ForecastOptions())
    assert f["overdueTotal"] == 0.0 and f["outstandingTotal"] == 0.0
    assert f["recommendedChase"]["invoiceIds"] == []
