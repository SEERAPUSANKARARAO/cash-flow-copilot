# /// script
# requires-python = ">=3.10"
# dependencies = ["python-pptx>=1.0"]
# ///
"""Builds the HackLabify V1.0 pitch deck for the SMB Cash-Flow Copilot.

Run (recommended — auto-installs deps in an isolated env, no pip needed):
    uv run deck/build_pptx.py

Or with plain Python (requires `pip install python-pptx` first):
    python3 deck/build_pptx.py

Outputs deck/cash-flow-copilot.pptx (+ .pdf if LibreOffice is available).
Regenerate this file rather than hand-editing the .pptx.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pptx.util import Inches, Pt  # noqa: E402
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR  # noqa: E402
from pptx.enum.shapes import MSO_SHAPE  # noqa: E402

from pptx_builder import (  # noqa: E402
    Theme, new_deck, clear, header, footer, footnote, kpi, callout,
    pillar, bullets, table, dbox, arrow, txt, check_bounds, export_pdf, _fill,
)

# ---- Brand: indigo + emerald, matching the app ----
th = Theme(
    primary="4F46E5",       # indigo-600
    primary_dark="3730A3",  # indigo-800
    accent="F59E0B",        # amber-500 (accent bars / arrows)
    ink="0F172A",
    mute="64748B",
    grey="CBD5E1",
    light="EEF2FF",         # indigo-50
    light2="E0E7FF",        # indigo-100
    font="Arial",
    tag="HackLabify V1.0 · AI Innovation Sprint",
)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cash-flow-copilot.pptx")
prs, s = new_deck(7)

# ============================================================ 1 · TITLE
sl = s[0]; clear(sl)
bg = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(10), Inches(5.625))
_fill(bg, th.c("primary_dark"))
band = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(3.95), Inches(10), Inches(0.06))
_fill(band, th.c("accent"))
txt(sl, th, 0.7, 1.35, 8.6, 1.0, "Cash-Flow Copilot", 46, th.c("white"), bold=True)
txt(sl, th, 0.72, 2.55, 8.6, 1.2,
    "AI that predicts the cash crunch for small businesses —\nand drafts the invoice chases to prevent it.",
    18, th.c("light2"))
txt(sl, th, 0.72, 4.15, 8.6, 0.4,
    "HackLabify V1.0   ·   AI Innovation Sprint   ·   2-day sprint at Master's Union, Gurugram",
    12, th.c("white"), bold=True)
txt(sl, th, 0.72, 4.62, 8.6, 0.4, "Built solo by  Sankararao Seerapu", 11, th.c("grey"))

# ============================================================ 2 · PROBLEM
sl = s[1]; clear(sl)
header(sl, th, "Profitable on paper. Out of cash in practice.")
kpi(sl, th, 0.5, 1.25, 2.9, 1.15, "~82%", "of failed small businesses cite cash-flow problems")
kpi(sl, th, 3.55, 1.25, 2.9, 1.15, "#1", "cause of small-business failure")
kpi(sl, th, 6.6, 1.25, 2.9, 1.15, "60+ days", "typical wait to get an invoice paid (DSO)")
bullets(sl, th, 0.55, 2.7, 9.0, 1.6, [
    "Owners can't see a cash crunch coming — spreadsheets show the past, not the next 60 days.",
    "Unpaid invoices pile up; reminders go out too late, if at all.",
    "By the time the bank balance looks scary, payroll or rent is already due.",
], size=13, gap=8)
callout(sl, th, 0.5, 4.25, 9.0, 0.72, "In plain terms",
        "A healthy, profitable business can still die simply because the money it is owed "
        "arrives after the bills it must pay.")
footnote(sl, th, "Cash-flow failure figure: widely-cited U.S. Bank study (attrib. Jessie Hagen); repeated by SCORE / SBA. Commonly oversimplified — used here as directional.")
footer(sl, th, "Cash-Flow Copilot", 2)

# ============================================================ 3 · SOLUTION
sl = s[2]; clear(sl)
header(sl, th, "Forecast the crunch — then act on it")
pillar(sl, th, 0.5, 1.3, 2.9, 2.35, "1 · PREDICT",
       ["Learns each customer's real payment timing (Bayesian shrinkage)",
        "Bands from each customer's own variance; risk-adjusted",
        "Flags the exact day you dip below buffer"],
       "See the crunch weeks early")
pillar(sl, th, 3.55, 1.3, 2.9, 2.35, "2 · PRIORITISE",
       ["Ranks unpaid invoices by impact",
        "Finds the smallest set to chase",
        "Shows exactly what averts the shortfall"],
       "Know who to chase first")
pillar(sl, th, 6.6, 1.3, 2.9, 2.35, "3 · ACT",
       ["Auto-drafts polite, escalating reminders",
        "Friendly → firm → final tone",
        "Owner approves & sends in one click"],
       "Collect the cash, not just chart it")
callout(sl, th, 0.5, 4.25, 9.0, 0.72, "Why it's different",
        "Not a dashboard and not a chatbot — a forecast that turns into action. "
        "It doesn't just warn you; it drafts the emails that fix the problem.")
footer(sl, th, "Cash-Flow Copilot", 3)

# ============================================================ 4 · DEMO (concrete)
sl = s[3]; clear(sl)
header(sl, th, "A real crunch, averted — live in the demo")
txt(sl, th, 0.55, 1.15, 9.0, 0.35,
    "Rangoli Interiors — a small design-and-build studio (seeded demo data):",
    12, th.c("mute"), italic=True)
table(sl, th, [
    ["Signal", "What the Copilot shows"],
    ["Cash today", "₹3,80,000"],
    ["Projected low point", "−₹20,000 on 12 Aug  (₹1,20,000 below buffer)"],
    ["AI recommendation", "Chase INV-1030 (Vertex, ₹3,10,000)"],
    ["Outcome", "Pulls ₹3.1L forward → shortfall averted, stays solvent"],
], l=0.5, t=1.55, w=9.0, col_w=[2.2, 5.0], hl_last=True, row_h=0.46)
callout(sl, th, 0.5, 4.25, 9.0, 0.72, "The 'aha' moment",
        "In one screen the owner goes from “I think we're fine” to a dated warning and a "
        "one-click email that keeps the lights on.")
footer(sl, th, "Cash-Flow Copilot", 4)

# ============================================================ 5 · HOW IT WORKS
sl = s[4]; clear(sl)
header(sl, th, "How it works")
# horizontal flow of 5 boxes
bw, bh, top = 1.62, 0.95, 1.55
xs = [0.5, 2.37, 4.24, 6.11, 7.98]
labels = ["Invoices + expenses\n(seed / CSV)",
          "Deterministic\nforecast engine",
          "LLM (Llama 3.3\non Groq) drafts",
          "Owner reviews\n& approves",
          "Reminder sent ·\ncrunch averted"]
fills = [th.c("light2"), th.c("primary"), th.c("primary"), th.c("light2"), th.c("light2")]
txts = [th.c("ink"), th.c("white"), th.c("white"), th.c("ink"), th.c("ink")]
for x, lbl, fc, tc in zip(xs, labels, fills, txts):
    dbox(sl, th, x, top, bw, bh, lbl, fill=fc, txtc=tc, size=9.5, bold=True)
for x in xs[:-1]:
    arrow(sl, th, x + bw + 0.005, top + bh / 2 - 0.11, w=0.24, h=0.22)
callout(sl, th, 0.5, 3.05, 9.0, 0.82, "Deterministic core, AI on top",
        "The forecast math is a pure function that always runs. An open-source Llama model "
        "(via Groq) adds the explanation and the drafted emails. If the AI is unavailable, the "
        "app still fully works on a built-in fallback — so the demo never breaks.")
bullets(sl, th, 0.55, 4.05, 9.0, 0.9, [
    "Two tiers: a Python/FastAPI backend owns all logic (variance model · Bayesian shrinkage · Decimal money); Next.js UI. Llama 3.3 via Groq.",
    "64 automated tests (pytest + vitest), incl. a golden test that pins the demo forecast; live CSV/PDF/photo import re-runs it on the owner's numbers.",
], size=11, gap=5)
footer(sl, th, "Cash-Flow Copilot", 5)

# ============================================================ 6 · WHY IT WINS
sl = s[5]; clear(sl)
header(sl, th, "Built for the judging rubric")
table(sl, th, [
    ["Dimension", "Our edge"],
    ["Impact", "Attacks the #1 cause of SMB failure; ROI is measurable (shortfall avoided, DSO ↓)"],
    ["Creativity", "Forecast + agentic action in one loop — not another dashboard or chatbot"],
    ["Design", "One crisp screen: crunch → advice → one-click email; demos in under 2 minutes"],
    ["Execution", "Working end-to-end today; 64 passing tests + a rigorous per-customer variance model — holds up to scrutiny"],
], l=0.5, t=1.3, w=9.0, col_w=[1.8, 5.4], row_h=0.58)
callout(sl, th, 0.5, 4.55, 9.0, 0.55, "Useful over flashy",
        "HackLabify rewards working prototypes that solve real problems. This one does — "
        "and you can hand it to a real shop owner tomorrow.")
footer(sl, th, "Cash-Flow Copilot", 6)

# ============================================================ 7 · BUILT + ROADMAP + ASK
sl = s[6]; clear(sl)
header(sl, th, "Working today · what's next")
pillar(sl, th, 0.5, 1.3, 4.35, 2.55, "SHIPPED (demo-ready)",
       ["60-day forecast · variance-based confidence bands",
        "Per-customer learning + collection-risk model",
        "AI advisory + one-click reminder emails",
        "What-if simulator (chase / defer)",
        "CSV/PDF/photo import · 64 tests · fallback"],
       "A real, clickable product — not slides")
pillar(sl, th, 5.15, 1.3, 4.35, 2.55, "ROADMAP",
       ["Real email + WhatsApp reminder sending",
        "Sync with Tally / Zoho / QuickBooks",
        "Bank-feed cash balances",
        "Multiple what-if scenarios",
        "Multi-business accounts"],
       "From demo to daily tool for SMBs")
callout(sl, th, 0.5, 4.45, 9.0, 0.62, "The ask",
        "Mentor feedback on the collections model, and intros to small-business owners we can "
        "pilot with after V1.0.")
footer(sl, th, "Cash-Flow Copilot", 7)

# ---- save, validate, export ----
prs.save(OUT)
oob = check_bounds(prs)
if oob:
    print("WARNING — off-slide shapes:", oob)
else:
    print("OK — all shapes in bounds.")
print("Saved:", OUT)

try:
    pdf = export_pdf(OUT)
    print("PDF:", pdf)
except Exception as e:
    print("PDF export skipped:", e)
