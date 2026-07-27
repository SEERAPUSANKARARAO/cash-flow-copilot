# HackLabify V1.0 — Submission Pack

Copy-paste answers for the Hack2skill submission form. Fill the three `<...>`
links once they exist (demo video, GitHub repo, live URL).

---

**Project name:** Cash-Flow Copilot

**Tagline:** AI that predicts a small business's cash crunch — and drafts the invoice chases to prevent it.

**Track:** AI Innovation Sprint

**Team:** Solo — Sankararao Seerapu

---

**Problem statement**

Most small businesses that fail are profitable on paper — they fail because of *timing*. Money they are owed arrives after the bills they must pay (rent, payroll, suppliers), and owners can't see the crunch coming because spreadsheets show the past, not the next 60 days. A widely-cited U.S. Bank study attributes ~82% of small-business failures to poor cash-flow management — the #1 cause.

**Solution**

Cash-Flow Copilot forecasts a business's bank balance day-by-day, flags the exact date cash drops below a safe buffer, ranks which unpaid invoices to chase to close the gap, and uses an AI model to draft the reminder emails — which the owner approves and sends in one click. It doesn't just chart the problem; it drafts the fix.

**Key features**

- 60-day cash-flow forecast with a clear, dated shortfall warning.
- **Per-customer payment learning** — learns each customer's real payment delay from their
  paid-invoice history using **median + Bayesian shrinkage** (thin history shrinks toward a
  global prior), instead of a flat assumption.
- **Confidence bands from real variance** — best / expected / worst-case cash lines, the
  band width derived from each customer's *own* payment variance, not a single guess.
- **Risk-aware** — a collection-probability model quantifies at-risk receivables (amounts
  likely to arrive late or never), feeding the worst-case line.
- **What-if simulator** — toggle "chase the recommended invoices" or "defer non-essential
  expenses" and watch the crunch move in real time.
- AI "what to do this week" advisory in plain language.
- Ranked receivables — the smallest set of invoices to chase to avert the crunch.
- One-click AI-drafted reminder emails (friendly / firm / final tone), with approve-to-send.
- **Scan an invoice (PDF or photo) → AI extracts customer / amount / due date** and
  pre-fills the form; or add one by typing, or upload a CSV. Meets owners wherever their
  data is — no spreadsheet required.
- Deterministic fallback so the app works even if the AI is unavailable.

**How it works**

Two tiers. A **Python/FastAPI backend owns all the logic**; the Next.js frontend is pure
UI. The forecasting engine is transparent, deterministic calculation — no black box: it
**learns each customer's typical payment delay** (median + Bayesian shrinkage for thin
history), projects risk-adjusted payments against scheduled expenses to find the low point,
and shows a confidence band whose width comes from each customer's *actual* payment
variance. Money is handled as `Decimal` (exact ledger arithmetic). An open-source Llama 3.3
model (via the Groq API) sits on top to explain the forecast and draft the collection
emails; if it's unavailable, built-in templates keep every feature working. The whole thing
is covered by **64 automated tests** (43 backend `pytest` + 21 frontend `vitest`) plus a
13/13 live invoice-extraction harness — including a golden test that pins the demo forecast.

**Tech stack**

**Frontend:** Next.js, React, TypeScript, Tailwind CSS v4, Recharts, PapaParse.
**Backend:** Python, FastAPI, Pydantic (run with `uv`), Groq API running open-source Llama
3.3. **Tested:** pytest + vitest. Deployable as two services (frontend on Vercel, backend
container on Hugging Face Spaces).

**What makes it different**

Not a dashboard and not a chatbot — a forecast that turns into action. The reliable engine +
AI-for-reasoning split means the numbers never hallucinate. The modeling is genuinely
rigorous — per-customer variance intervals with Bayesian shrinkage, a collection-risk model,
Decimal money, and 64 passing tests — so it holds up to scrutiny, and the owner still gets a
concrete, dated, one-click fix.

**Impact (with source)**

Cash-flow problems are the #1 cause of small-business failure (~82%, widely-cited U.S. Bank study attributed to Jessie Hagen; repeated by SCORE / SBA — commonly oversimplified, used here as directional).

---

**Links**

- **Live demo:** https://cash-flow-copilot-rho.vercel.app
- **GitHub repository:** https://github.com/SEERAPUSANKARARAO/cash-flow-copilot
- **Backend API (health):** https://cash-flow-copilot-api.onrender.com
- Demo video (2–3 min): `<unlisted YouTube / Drive link — to record>`
- Pitch deck: attach `deck/cash-flow-copilot.pdf` (formal brief: `deck/cash-flow-copilot-formal.pdf`)

> Hosting: frontend on Vercel, backend on Render (both free tiers). The Render backend
> sleeps when idle — open the live demo ~30–60s before presenting so it's warm.
