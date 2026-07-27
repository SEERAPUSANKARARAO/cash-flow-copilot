"""The statistical core: shrinkage, robustness, variance floor, collection risk."""

from stats import (
    COLLECT_FLOOR,
    MIN_DELAY_STD,
    fit_delay_models,
    prob_collect,
)

PRIOR_MEAN = 12.0
PRIOR_STD = 8.0


def _fit(samples):
    return fit_delay_models(samples, PRIOR_MEAN, PRIOR_STD)


def test_thin_sample_is_shrunk_toward_prior():
    # One observation far from the prior should NOT be trusted fully.
    m = _fit({"A": [30.0]})["A"]
    assert m.samples == 1
    # weight = 1/(1+3) = 0.25 -> 0.25*30 + 0.75*12 = 16.5
    assert m.mean == 16.5
    assert PRIOR_MEAN < m.mean < 30.0  # pulled toward prior, not at the raw value


def test_large_sample_trusts_the_customer():
    delays = [20.0] * 30  # lots of evidence they pay ~20 days late
    m = _fit({"B": delays})["B"]
    assert abs(m.mean - 20.0) < 1.0  # weight ~0.9 -> close to the observed value


def test_median_is_robust_to_a_single_outlier():
    # One catastrophic late payment shouldn't dominate the central estimate.
    with_outlier = _fit({"C": [10.0, 10.0, 10.0, 200.0]})["C"]
    assert with_outlier.raw_median == 10.0  # median ignores the 200 outlier


def test_variance_has_a_floor():
    # A customer who paid the exact same delay twice still carries uncertainty.
    m = _fit({"D": [12.0, 12.0]})["D"]
    assert m.std >= MIN_DELAY_STD


def test_empty_customer_is_skipped():
    assert _fit({"E": []}) == {}


def test_prob_collect_is_high_when_current_and_decays():
    assert prob_collect(0) == 1.0
    assert prob_collect(0) > prob_collect(30) > prob_collect(120)


def test_prob_collect_never_below_floor():
    assert prob_collect(100000) >= COLLECT_FLOOR
    assert prob_collect(-5) == 1.0  # negative overdue clamped to 0
