"""Money is handled as Decimal, never binary float.

Currency arithmetic on floats accumulates representation error (0.1 + 0.2 ≠ 0.3)
and Python's default round() is banker's rounding — both are unacceptable in a
ledger. We parse every amount to Decimal via its string form, do all arithmetic in
Decimal, and only convert to float (rounded to paise, half-up) at the API boundary.
"""

from decimal import Decimal, ROUND_HALF_UP

CENTS = Decimal("0.01")
ZERO = Decimal("0")


def money(x) -> Decimal:
    """Parse any number-ish value into an exact Decimal (via str, not the float repr)."""
    return Decimal(str(x))


def to_float(d: Decimal) -> float:
    """Round to paise (half-up) and hand back a JSON-friendly float at the boundary."""
    return float(d.quantize(CENTS, rounding=ROUND_HALF_UP))
