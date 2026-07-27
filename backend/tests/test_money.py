"""Money must be exact (Decimal), never binary-float."""

from decimal import Decimal

from money import ZERO, money, to_float


def test_money_parses_exactly():
    # The classic float trap: 0.1 + 0.2 != 0.3 in binary float.
    assert money("0.1") + money("0.2") == money("0.3")
    assert money(0.1) + money(0.2) == money("0.3")  # via str() bridge


def test_to_float_rounds_half_up_to_paise():
    assert to_float(money("100.005")) == 100.01  # half-up, not banker's
    assert to_float(money("100.004")) == 100.0
    assert to_float(money("380000")) == 380000.0


def test_zero_is_decimal():
    assert ZERO == Decimal("0")
    assert money(5) + ZERO == money(5)


def test_large_sum_is_exact():
    total = sum((money("0.1") for _ in range(10)), ZERO)
    assert total == money("1.0")  # would be 0.9999999999999999 in float
