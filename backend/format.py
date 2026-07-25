"""Indian-numbering currency + date formatting helpers."""

_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
           "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def inr(n: float) -> str:
    """Indian-grouped rupee string: 380000 -> ₹3,80,000."""
    neg = n < 0
    x = str(abs(int(round(n))))
    if len(x) > 3:
        last3, rest = x[-3:], x[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        x = ",".join(parts) + "," + last3
    return ("-" if neg else "") + "₹" + x


def long_date(iso: str) -> str:
    """2026-08-12 -> 12 Aug 2026."""
    try:
        y, m, d = iso.split("-")
        return f"{int(d)} {_MONTHS[int(m) - 1]} {y}"
    except Exception:
        return iso
