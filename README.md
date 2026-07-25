---
title: Cash-Flow Copilot
emoji: 💸
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# Cash-Flow Copilot

**AI that predicts a small business's cash crunch — and drafts the invoice chases to prevent it.**

Built for **HackLabify V1.0** (AI Innovation Sprint). Most small businesses that fail are
profitable on paper — they fail because money they're *owed* arrives after the bills they
must *pay*. Cash-Flow Copilot forecasts the shortfall weeks early, tells the owner exactly
which invoices to chase, and writes the reminder emails for them.

![Cash-Flow Copilot dashboard](docs/screenshot.png)

## What it does

1. **Forecasts** the bank balance day-by-day for 60 days and flags the exact date cash
   drops below a safe buffer — with best/expected/worst **confidence bands**.
2. **Learns** each customer's real payment delay from their paid-invoice history, instead
   of assuming everyone pays on the same schedule.
3. **Advises** — a plain-language "what to do this week" from an LLM.
4. **Prioritises** — ranks the smallest set of unpaid invoices to chase to close the gap.
5. **Simulates** — a what-if toggle: chase invoices / defer expenses and watch the crunch
   move live.
6. **Acts** — one-click AI-drafted reminder emails (friendly / firm / final tone) that the
   owner approves and sends.
7. **Runs on your data** — upload an invoices CSV and the forecast re-runs live.

### The demo story (seeded data)

"Rangoli Interiors" has ₹3.8L in the bank and feels fine — but the forecast shows cash
going to **−₹20,000 on 12 Aug**, ₹1.2L below buffer. The Copilot recommends chasing one
invoice (INV-1030, ₹3.1L) which pulls enough cash forward to avert the crunch, and drafts
the email to do it.

## How it works — deterministic core, AI on top

- The **forecast is a pure, deterministic engine** ([`src/lib/forecast.ts`](src/lib/forecast.ts)) —
  transparent math, no black box. It projects expected invoice payments against scheduled
  expenses to find the low point and the minimal set of receivables to accelerate.
- An **open-source Llama 3.3 model (via the Groq API)** sits on top for the two language
  tasks: the advisory and the drafted emails ([`src/lib/llm.ts`](src/lib/llm.ts)).
- **Graceful fallback:** with no API key, both AI features return deterministic templates,
  so the app fully works offline — the demo can never break.

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Groq API (Llama 3.3) ·
PapaParse. Deployable on Vercel.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

### Enable the live AI (optional)

The app works without a key (deterministic fallback). For live AI advisory + emails, get a
free key at [console.groq.com](https://console.groq.com) and create `.env.local`:

```bash
GROQ_API_KEY=gsk_your_key_here
# optional — defaults to llama-3.3-70b-versatile
# GROQ_MODEL=llama-3.3-70b-versatile
```

`.env.local` is git-ignored and never committed.

### Other commands

```bash
npm run build      # production build
npm start          # serve the production build
npm run lint       # eslint
```

### Optional: Python (FastAPI) backend

The AI endpoints also exist as a standalone **Python/FastAPI** service
([`backend/main.py`](backend/main.py)) — same request/response shape, same Groq +
fallback logic. The React UI is identical either way; it just calls a different URL.

```bash
uv run backend/main.py          # starts FastAPI on http://localhost:8000 (auto-installs deps)
```

Then point the frontend at it by adding this to `.env.local` and restarting `npm run dev`:

```bash
NEXT_PUBLIC_API_BASE=http://localhost:8000
```

Leave `NEXT_PUBLIC_API_BASE` unset to use the built-in Next.js API routes (the default).
The forecast math stays client-side; only the advisory + email drafting move to Python.

## Project structure

```
src/
  app/
    page.tsx              # dashboard (client)
    api/advisory/         # AI weekly advisory endpoint (+ deterministic mock)
    api/draft-email/      # AI reminder-email drafting (+ deterministic mock)
  components/             # KPI cards, forecast chart, advisory, invoice table, CSV upload
  lib/
    forecast.ts           # pure cash-flow projection engine (the analytical core)
    llm.ts                # single LLM integration point (Groq)
    data.ts               # seeded demo dataset
    csv.ts                # CSV import
deck/                     # pitch deck build script + generated .pptx/.pdf + demo script
```

## Pitch materials

- Deck: [`deck/cash-flow-copilot.pdf`](deck/cash-flow-copilot.pdf) (regenerate with
  `uv run deck/build_pptx.py` — auto-installs deps; or `python3 deck/build_pptx.py`)
- Demo script: [`deck/DEMO_SCRIPT.md`](deck/DEMO_SCRIPT.md)
- Submission copy: [`SUBMISSION.md`](SUBMISSION.md)

---

Solo build by Sankararao Seerapu · HackLabify V1.0 · AI Innovation Sprint
