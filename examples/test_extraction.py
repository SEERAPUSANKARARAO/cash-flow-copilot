# /// script
# requires-python = ">=3.10"
# dependencies = ["requests>=2.31"]
# ///
"""Automated extraction test — validates the backend against EXPECTED.json.

Prereq: the backend must be running (cd backend && uv run main.py) with GROQ_API_KEY set.
Run:    uv run examples/test_extraction.py   [API_BASE=http://localhost:8000]

For each fixture it POSTs to the backend and checks customer / amount / dueDate
against the ground truth, printing a pass/fail table + overall score. PDFs hit
/api/extract-invoice; noisy-text fixtures hit /api/extract-text; PNG photos are
listed as manual (they use in-browser OCR).
"""

import json
import os
import sys

import requests

BASE = os.getenv("API_BASE", "http://localhost:8000")
HERE = os.path.dirname(os.path.abspath(__file__))
INV = os.path.join(HERE, "invoices")


def norm(s):
    return (str(s).strip().lower()) if s not in (None, "") else None


def customer_ok(got, exp):
    g, e = norm(got), norm(exp)
    if e is None:
        return g is None
    if g is None:
        return False
    return e in g or g in e


def amount_ok(got, exp):
    if exp is None:
        return got in (None, 0)
    try:
        return got is not None and abs(float(got) - float(exp)) < 1.0
    except Exception:
        return False


def date_ok(got, exp):
    if exp is None:
        return got in (None, "", "null")
    return str(got) == str(exp)


def call(entry):
    if entry["type"] == "pdf":
        with open(os.path.join(INV, entry["file"]), "rb") as fh:
            r = requests.post(
                f"{BASE}/api/extract-invoice",
                files={"file": (entry["file"], fh, "application/pdf")},
                timeout=60,
            )
        return r.json()
    if entry["type"] == "text":
        r = requests.post(f"{BASE}/api/extract-text", json={"text": entry["text"]}, timeout=60)
        return r.json()
    return None  # png = manual


def main():
    try:
        requests.get(BASE, timeout=5)
    except Exception:
        print(f"✗ Backend not reachable at {BASE}. Start it: cd backend && uv run main.py")
        sys.exit(1)

    manifest = json.load(open(os.path.join(INV, "EXPECTED.json")))
    tested = passed = 0
    manual = []
    print(f"\n  Extraction test against {BASE}\n  " + "-" * 74)
    print(f"  {'fixture':<20} {'cust':<5} {'amount':<16} {'due date':<20} {'result'}")
    print("  " + "-" * 74)

    for e in manifest:
        if e["type"] == "png":
            manual.append(e["key"])
            continue
        exp = e["expect"]
        try:
            got = call(e)
        except Exception as err:
            print(f"  {e['key']:<20} ERROR: {err}")
            tested += 1
            continue
        c_ok = customer_ok(got.get("customer"), exp["customer"])
        a_ok = amount_ok(got.get("amount"), exp["amount"])
        d_ok = date_ok(got.get("dueDate"), exp["dueDate"])
        ok = c_ok and a_ok and d_ok
        tested += 1
        passed += ok
        amt = "-" if got.get("amount") is None else f"{got.get('amount'):.0f}"
        print(
            f"  {e['key']:<20} {'✓' if c_ok else '✗':<5} "
            f"{amt + (' ✓' if a_ok else ' ✗'):<16} "
            f"{str(got.get('dueDate')) + (' ✓' if d_ok else ' ✗'):<20} "
            f"{'PASS' if ok else 'FAIL'}"
        )

    print("  " + "-" * 74)
    print(f"  Auto-tested: {passed}/{tested} passed   ({100*passed//max(tested,1)}%)")
    if manual:
        print(f"  Manual (photo→OCR in browser): {', '.join(manual)}")
    print()
    sys.exit(0 if passed == tested else 2)


if __name__ == "__main__":
    main()
