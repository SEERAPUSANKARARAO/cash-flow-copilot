"""Statistical models for receivables — the data-science core.

Two small, fully-parameterised models (no hidden magic numbers, everything is a
named constant you can tune or learn):

1. Payment-delay model (per customer): robust central tendency (median) plus an
   empirical-Bayes shrinkage toward a global prior when the sample is thin, so a
   customer with one paid invoice is NOT trusted like one with twenty. It exposes
   an uncertainty (std) that drives the forecast's confidence band — the band is
   derived from real per-customer variance, not a flat guess.

2. Collection-risk model (per invoice): probability an unpaid invoice is ever
   collected, decaying with how overdue it is. Feeds an "at-risk" figure and the
   pessimistic (worst-case) band, so the forecast is risk-aware rather than
   assuming 100% collection.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import exp, sqrt
from statistics import median

# ---- payment-delay model ----
SHRINKAGE_K = 3.0  # pseudo-count: trust weight = n / (n + K) toward the prior
MIN_DELAY_STD = 4.0  # variance floor (days) — thin history must not look certain
BAND_Z = 1.0  # band half-width in standard deviations (≈68% interval)


@dataclass
class DelayModel:
    mean: float  # shrunk expected delay, in days after the due date
    std: float  # shrunk uncertainty, in days
    samples: int
    raw_median: float


def _sample_std(xs: list[float], center: float) -> float:
    if len(xs) < 2:
        return 0.0
    return sqrt(sum((x - center) ** 2 for x in xs) / (len(xs) - 1))


def fit_delay_models(
    samples_by_customer: dict[str, list[float]],
    prior_mean: float,
    prior_std: float,
) -> dict[str, DelayModel]:
    """Fit a shrunk delay model per customer from their observed delays (days)."""
    out: dict[str, DelayModel] = {}
    for customer, delays in samples_by_customer.items():
        n = len(delays)
        if n == 0:
            continue
        m = float(median(delays))  # robust to a single outlier late payment
        s = _sample_std(delays, m)
        w = n / (n + SHRINKAGE_K)  # more samples → trust the customer's own history
        shrunk_mean = w * m + (1 - w) * prior_mean
        shrunk_std = max(MIN_DELAY_STD, w * s + (1 - w) * prior_std)
        out[customer] = DelayModel(shrunk_mean, shrunk_std, n, m)
    return out


# ---- collection-risk model ----
COLLECT_FLOOR = 0.55  # floor recovery rate even for very stale invoices
COLLECT_DECAY = 75.0  # days; larger = slower decay of collection probability


def prob_collect(days_overdue: float) -> float:
    """P(invoice is eventually collected) as a function of days overdue.

    0 days overdue ≈ 1.0, decaying exponentially toward COLLECT_FLOOR. A stated,
    tunable assumption — swap for a fitted survival model when real outcome data
    exists.
    """
    d = max(0.0, days_overdue)
    return COLLECT_FLOOR + (1.0 - COLLECT_FLOOR) * exp(-d / COLLECT_DECAY)
