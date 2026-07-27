# /// script
# requires-python = ">=3.10"
# dependencies = ["python-pptx>=1.0"]
# ///
"""Formal 8-slide brief for Cash-Flow Copilot — for a non-technical business
audience (hackathon judges + prospective small-business customers).

Goal: show it reliably prevents cash crunches and is production-ready.
One idea per slide · evidence with cited sources · plain-language callouts.

Run:  uv run deck/build_formal_deck.py     (auto-installs python-pptx)
Out:  deck/cash-flow-copilot-formal.pptx (+ .pdf)
Regenerate this file rather than hand-editing the .pptx.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pptx.util import Inches  # noqa: E402
from pptx.enum.text import PP_ALIGN  # noqa: E402
from pptx.enum.shapes import MSO_SHAPE  # noqa: E402

from pptx_builder import (  # noqa: E402
    Theme, new_deck, clear, header, footer, footnote, kpi, callout,
    pillar, bullets, table, dbox, arrow, txt, check_bounds, export_pdf, _fill,
)

# ---- Brand: indigo + amber, matching the app ----
th = Theme(
    primary="4F46E5",       # indigo-600
    primary_dark="3730A3",  # indigo-800
    accent="F59E0B",        # amber-500
    ink="0F172A",
    mute="64748B",
    grey="CBD5E1",
    light="EEF2FF",         # indigo-50
    light2="E0E7FF",        # indigo-100
    font="Arial",
    tag="HackLabify V1.0 · AI Innovation Sprint",
)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cash-flow-copilot-formal.pptx")
prs, s = new_deck(8)

# ============================================================ 1 · TITLE
sl = s[0]; clear(sl)
bg = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(10), Inches(5.625))
_fill(bg, th.c("primary_dark"))
band = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(3.95), Inches(10), Inches(0.06))
_fill(band, th.c("accent"))
txt(sl, th, 0.7, 1.30, 8.6, 1.0, "Cash-Flow Copilot", 46, th.c("white"), bold=True)
txt(sl, th, 0.72, 2.48, 8.6, 1.2,
    "AI that predicts a small business's cash crunch —\nand drafts the invoice chases to prevent it.",
    18, th.c("light2"))
txt(sl, th, 0.72, 4.12, 8.6, 0.4,
    "A brief for judges & small-business owners   ·   Reliable forecast · production-ready",
    12, th.c("white"), bold=True)
txt(sl, th, 0.72, 4.60, 8.6, 0.4, "Built solo by  Sankararao Seerapu   ·   HackLabify V1.0", 11, th.c("grey"))

# ============================================================ 2 · PROBLEM (evidence)
sl = s[1]; clear(sl)
header(sl, th, "Profitable on paper. Out of cash in practice.")
kpi(sl, th, 0.5, 1.25, 2.9, 1.15, "~82%", "of failed small businesses cite cash-flow problems")
kpi(sl, th, 3.55, 1.25, 2.9, 1.15, "#1", "cause of small-business failure")
kpi(sl, th, 6.6, 1.25, 2.9, 1.15, "60+ days", "typical wait to get an invoice paid")
bullets(sl, th, 0.55, 2.7, 9.0, 1.5, [
    "Owners can't see a crunch coming — spreadsheets show the past, not the next 60 days.",
    "Money owed arrives after the bills that must be paid: rent, payroll, suppliers.",
    "By the time the balance looks scary, the payment is already due.",
], size=13, gap=8)
callout(sl, th, 0.5, 4.22, 9.0, 0.72, "In plain terms",
        "A healthy, profitable business can still fail — simply because the money it is owed "
        "arrives after the bills it must pay.")
footnote(sl, th, "Source: widely-cited U.S. Bank study (attrib. Jessie Hagen); repeated by SCORE / SBA. Commonly oversimplified — used here as directional.")
footer(sl, th, "Cash-Flow Copilot", 2)

# ============================================================ 3 · WHAT IT DOES (flow)
sl = s[2]; clear(sl)
header(sl, th, "What Cash-Flow Copilot does")
bw, bh, top = 1.62, 1.05, 1.75
xs = [0.5, 2.37, 4.24, 6.11, 7.98]
labels = ["Import invoices\n(scan · CSV · type)",
          "Forecast the\ncash crunch",
          "Rank who to\nchase first",
          "Draft the\nreminder emails",
          "Crunch averted ·\ncash stays safe"]
fills = [th.c("light2"), th.c("primary"), th.c("primary"), th.c("primary"), th.c("light2")]
txts = [th.c("ink"), th.c("white"), th.c("white"), th.c("white"), th.c("ink")]
for x, lbl, fc, tc in zip(xs, labels, fills, txts):
    dbox(sl, th, x, top, bw, bh, lbl, fill=fc, txtc=tc, size=10, bold=True)
for x in xs[:-1]:
    arrow(sl, th, x + bw + 0.005, top + bh / 2 - 0.11, w=0.24, h=0.22)
callout(sl, th, 0.5, 3.35, 9.0, 0.82, "The loop, in one sentence",
        "It doesn't just warn you — it turns the forecast into a ranked to-do list and the "
        "actual emails that collect the cash, which the owner approves in one click.")
footer(sl, th, "Cash-Flow Copilot", 3)

# ============================================================ 4 · PROOF (demo story)
sl = s[3]; clear(sl)
header(sl, th, "A real crunch, caught and averted")
txt(sl, th, 0.55, 1.12, 9.0, 0.35,
    "Rangoli Interiors — a small design-and-build studio (live demo data):",
    12, th.c("mute"), italic=True)
table(sl, th, [
    ["Signal", "What the Copilot shows"],
    ["Cash today", "₹3,80,000 — looks perfectly healthy"],
    ["Projected low point", "−₹20,000 on 12 Aug  (₹1,20,000 below the safe buffer)"],
    ["The recommendation", "Chase one invoice: INV-1030 (Vertex, ₹3,10,000)"],
    ["Outcome", "Pulls ₹3.1L forward → shortfall averted, stays solvent"],
], l=0.5, t=1.52, w=9.0, col_w=[2.3, 5.6], hl_last=True, row_h=0.47)
callout(sl, th, 0.5, 4.2, 9.0, 0.74, "The moment that lands",
        "In one screen the owner goes from “I think we're fine” to a dated warning and a "
        "one-click email that keeps the lights on.")
footer(sl, th, "Cash-Flow Copilot", 4)

# ============================================================ 5 · HOW IT WORKS (architecture)
sl = s[4]; clear(sl)
header(sl, th, "How it works — reliable by design")
dbox(sl, th, 2.15, 1.30, 5.7, 0.62,
     "FRONTEND · Next.js — shows forecast, approvals, uploads  (no business logic)",
     fill=th.c("light2"), txtc=th.c("ink"), size=10.5, bold=True)
arrow(sl, th, 4.9, 2.00, w=0.22, h=0.24, vert=True)
txt(sl, th, 5.2, 2.02, 2.5, 0.24, "HTTP · JSON", 9, th.c("mute"))
dbox(sl, th, 2.15, 2.36, 5.7, 0.62,
     "BACKEND · Python / FastAPI — owns ALL the logic",
     fill=th.c("primary"), txtc=th.c("white"), size=11.5, bold=True)
arrow(sl, th, 3.35, 3.04, w=0.2, h=0.16, vert=True)
arrow(sl, th, 6.55, 3.04, w=0.2, h=0.16, vert=True)
dbox(sl, th, 2.15, 3.24, 2.75, 0.74,
     "Forecast engine\nTransparent math · always runs",
     fill=th.c("light"), txtc=th.c("ink"), size=9.5, bold=True)
dbox(sl, th, 5.10, 3.24, 2.75, 0.74,
     "AI · Llama 3.3 (Groq)\nExplains + drafts emails",
     fill=th.c("light"), txtc=th.c("ink"), size=9.5, bold=True)
callout(sl, th, 0.5, 4.18, 9.0, 0.76, "In plain terms",
        "The numbers come from reliable math that always runs. The AI only writes the "
        "explanation and the reminder emails — so the forecast itself can never hallucinate.")
footer(sl, th, "Cash-Flow Copilot", 5)

# ============================================================ 6 · WHY YOU CAN TRUST IT (DS rigor)
sl = s[5]; clear(sl)
header(sl, th, "Why you can trust the forecast")
pillar(sl, th, 0.5, 1.28, 2.9, 2.2, "1 · LEARNS EACH PAYER",
       ["Uses each customer's real payment history",
        "Thin history shrinks toward a safe prior (Bayesian)",
        "No “everyone pays the same” guess"],
       "Personalised, not generic")
pillar(sl, th, 3.55, 1.28, 2.9, 2.2, "2 · HONEST UNCERTAINTY",
       ["Best/worst band from each payer's own variance",
        "Flags cash likely to arrive late — or never",
        "Shows a range, not false precision"],
       "Confidence you can rely on")
pillar(sl, th, 6.6, 1.28, 2.9, 2.2, "3 · EXACT MONEY",
       ["Every rupee tracked as exact Decimal",
        "No binary-float rounding drift",
        "Ledger-grade arithmetic"],
       "Auditable to the paise")
callout(sl, th, 0.5, 4.08, 9.0, 0.78, "In plain terms",
        "It learns how each of your customers actually pays, is honest about what it can't "
        "know, and never fudges a rupee — so the forecast holds up to scrutiny.")
footer(sl, th, "Cash-Flow Copilot", 6)

# ============================================================ 7 · PRODUCTION-READY (evidence)
sl = s[6]; clear(sl)
header(sl, th, "Built to ship, not just to demo")
kpi(sl, th, 0.5, 1.28, 2.15, 1.12, "64", "automated tests, all passing")
kpi(sl, th, 2.78, 1.28, 2.15, 1.12, "13/13", "invoice reads correct (AI)")
kpi(sl, th, 5.06, 1.28, 2.15, 1.12, "18/18", "live endpoint checks pass")
kpi(sl, th, 7.34, 1.28, 2.15, 1.12, "0", "known failures")
bullets(sl, th, 0.55, 2.7, 9.0, 1.15, [
    "Two-tier build — backend logic and frontend UI are each covered by their own tests.",
    "Deploys as a Docker container; the AI key is injected as a secret, never hard-coded.",
    "Works fully offline: with no AI key, built-in templates keep every feature running.",
], size=11.5, gap=7)
callout(sl, th, 0.5, 4.28, 9.0, 0.7, "What this means",
        "This is a tested, deployable product — not slide-ware. You could hand it to a real "
        "shop owner tomorrow.")
footer(sl, th, "Cash-Flow Copilot", 7)

# ============================================================ 8 · BOTTOM LINE
sl = s[7]; clear(sl)
header(sl, th, "Working today · what's next")
pillar(sl, th, 0.5, 1.3, 4.35, 2.5, "SHIPPED — DEMO-READY",
       ["60-day forecast with a dated crunch warning",
        "Learns each customer + collection-risk model",
        "AI advisory + one-click reminder emails",
        "What-if simulator (chase / defer)",
        "Scan / CSV / type import · 64 passing tests"],
       "A real, clickable product")
pillar(sl, th, 5.15, 1.3, 4.35, 2.5, "WHAT'S NEXT",
       ["Send reminders by email + WhatsApp",
        "Sync with Tally / Zoho / QuickBooks",
        "Live bank-feed balances",
        "Multiple what-if scenarios",
        "Multi-business accounts"],
       "From demo to daily tool for SMBs")
callout(sl, th, 0.5, 4.45, 9.0, 0.6, "The bottom line",
        "Cash-flow kills most small businesses. Copilot sees the crunch weeks early and drafts "
        "the fix — reliably, and ready to ship.")
footer(sl, th, "Cash-Flow Copilot", 8)

# ---- save, validate, export ----
prs.save(OUT)
oob = check_bounds(prs)
print("WARNING — off-slide shapes:", oob) if oob else print("OK — all shapes in bounds.")
print("Saved:", OUT)
try:
    print("PDF:", export_pdf(OUT))
except Exception as e:
    print("PDF export skipped:", e)
