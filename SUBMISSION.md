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
- **Per-customer payment learning** — learns each customer's real payment delay from
  their paid-invoice history, instead of a flat assumption.
- **Confidence bands** — best / expected / worst-case cash lines, not a single guess.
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

A transparent, deterministic forecasting engine (pure calculation — no black box) does the
prediction: it **learns each customer's typical payment delay from history**, projects
expected payments against scheduled expenses to find the low point, and shows a best/worst
confidence band. An open-source Llama 3.3 model (via the Groq API) sits on top to explain
the forecast and draft the collection emails. If the model is unavailable, built-in
templates keep every feature working. Optional Python/FastAPI backend mirrors the AI
endpoints.

**Tech stack**

Next.js, React, TypeScript, Tailwind CSS, Recharts (forecast chart), Groq API running open-source Llama 3.3 (AI), PapaParse (CSV). Deployable on Vercel.

**What makes it different**

Not a dashboard and not a chatbot — a forecast that turns into action. The reliable engine + AI-for-reasoning split means the numbers never hallucinate, and the owner gets a concrete, dated, one-click fix.

**Impact (with source)**

Cash-flow problems are the #1 cause of small-business failure (~82%, widely-cited U.S. Bank study attributed to Jessie Hagen; repeated by SCORE / SBA — commonly oversimplified, used here as directional).

---

**Links (fill in)**

- Demo video (2–3 min): `<unlisted YouTube / Drive link>`
- GitHub repository: `<github.com/... link>`
- Live demo: `<vercel.app URL>`
- Pitch deck: attach `deck/cash-flow-copilot.pdf`
