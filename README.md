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

**▶ Live demo: https://cash-flow-copilot-rho.vercel.app**
*(free hosting — the backend sleeps when idle, so the first load may take ~30–50s to wake, then it's fast.)*

Built for **HackLabify V1.0** (AI Innovation Sprint). Most small businesses that fail are
profitable on paper — they fail because money they're *owed* arrives after the bills they
must *pay*. Cash-Flow Copilot forecasts the shortfall weeks early, tells the owner exactly
which invoices to chase, and writes the reminder emails for them.

![Cash-Flow Copilot dashboard](docs/screenshot.png)

## What it does

1. **Forecasts** the bank balance day-by-day for 60 days and flags the exact date cash
   drops below a safe buffer — with best/expected/worst **confidence bands derived from
   each customer's actual payment variance** (not a flat guess).
2. **Learns** each customer's real payment delay from their paid-invoice history
   (**median + Bayesian shrinkage** so a customer with one invoice isn't trusted like one
   with twenty), and is **risk-aware** — a collection-probability model flags receivables
   likely to arrive late or not at all.
3. **Advises** — a plain-language "what to do this week" from an LLM.
4. **Prioritises** — ranks the smallest set of unpaid invoices to chase to close the gap.
5. **Simulates** — a what-if toggle: chase invoices / defer expenses and watch the crunch
   move live.
6. **Acts** — one-click AI-drafted reminder emails (friendly / firm / final tone) that the
   owner approves and sends.
7. **Reads your invoices** — **scan a stack of invoices at once (PDFs, or photos via
   in-browser OCR) and the AI extracts them all**, add one by typing, remove any, or upload
   a CSV; the forecast re-runs live over the whole portfolio.

### The demo story (seeded data)

"Rangoli Interiors" has ₹3.8L in the bank and feels fine — but the forecast shows cash
going to **−₹20,000 on 12 Aug**, ₹1.2L below buffer. The Copilot recommends chasing one
invoice (INV-1030, ₹3.1L) which pulls enough cash forward to avert the crunch, and drafts
the email to do it.

## Architecture — modular two tiers

- **Backend (Python / FastAPI)** — owns *all* server logic: the deterministic forecast
  engine (learns per-customer payment delays, confidence bands, what-if levers), the demo
  data, and the AI advisory + email drafting via Groq. Lives in [`backend/`](backend/).
- **Frontend (Next.js / React)** — *pure UI*. Fetches the demo data, the forecast, and the
  AI responses from the backend over HTTP (typed client in [`src/lib/api.ts`](src/lib/api.ts)).
- **Graceful AI fallback:** with no Groq key the backend returns deterministic templates,
  so every feature still works. The forecast itself is transparent math — no black box.

## Tech stack

**Frontend:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Recharts · PapaParse.
**Backend:** Python · FastAPI · Pydantic · Groq (Llama 3.3), run with `uv`. Money is
handled as `Decimal` (exact ledger arithmetic, never binary float).
**Tested:** 64 automated tests — 43 backend (`pytest`) + 21 frontend (`vitest`), plus a
13/13 live LLM-extraction harness. A golden test pins the demo forecast so it can't regress.

## Run it (two services)

The frontend needs the backend running. Use two terminals.

**1 — Backend (Python API on :8000):**
```bash
cd backend && uv run main.py     # auto-installs deps, starts FastAPI
```

**2 — Frontend (Next.js UI on :3000):**
```bash
npm install
npm run dev
```
Open http://localhost:3000. The UI targets `http://localhost:8000` by default (override
with `NEXT_PUBLIC_API_BASE`).

### Enable live AI (optional)

Both services read `.env.local` at the repo root. Add a free
[Groq](https://console.groq.com) key for live advisory + emails (else deterministic
fallback):
```bash
GROQ_API_KEY=gsk_your_key_here
# GROQ_MODEL=llama-3.3-70b-versatile   (optional)
```
`.env.local` is git-ignored and never committed.

### Other commands
```bash
npm run build   # frontend production build
npm run lint    # eslint
npm test        # frontend unit tests (vitest)

cd backend && uv run --group dev pytest    # backend unit + contract tests
uv run examples/test_extraction.py         # live LLM invoice-extraction harness (needs a key)
```

## Project structure

```
backend/                  # Python / FastAPI — all server logic
  main.py                 # app + routes (CORS allowlist, logging, response_model contracts)
  forecast.py             # cash-flow projection engine (variance bands, risk, what-if)
  stats.py                # DS core: shrinkage delay model + collection-risk model
  money.py                # Decimal money helpers (exact currency arithmetic)
  services.py             # AI advisory + email drafting (+ deterministic fallback)
  llm.py  data.py  models.py  format.py  pyproject.toml
  tests/                  # pytest: stats, forecast (golden+edge), services, API contract
src/                      # Next.js / React — pure UI
  app/page.tsx            # dashboard (fetches everything from the backend)
  components/             # forecast chart, advisory, what-if, invoice table, add/scan form
  lib/api.ts              # typed backend client  ·  types.ts  ·  csv.ts  ·  format.ts
  **/*.test.ts(x)         # vitest unit tests (format, csv, CountUp, AddInvoiceForm)
deck/                     # pitch deck build script + generated .pptx/.pdf + demo script
```

## Pitch materials

- Deck: [`deck/cash-flow-copilot.pdf`](deck/cash-flow-copilot.pdf) (regenerate with
  `uv run deck/build_pptx.py` — auto-installs deps; or `python3 deck/build_pptx.py`)
- Demo script: [`deck/DEMO_SCRIPT.md`](deck/DEMO_SCRIPT.md)
- Submission copy: [`SUBMISSION.md`](SUBMISSION.md)

---

Solo build by Sankararao Seerapu · HackLabify V1.0 · AI Innovation Sprint
