@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Stack note:** This project runs **Next.js 16.2.10 + React 19 + Tailwind CSS v4** —
> a very new stack with breaking changes from older versions. Per `AGENTS.md` (imported
> above), consult `node_modules/next/dist/docs/` before writing framework code. Tailwind
> v4 is CSS-first (`@import "tailwindcss"` in `globals.css`; no `tailwind.config.js`).

## What this repository is

This is the codebase for a **HackLabify V1.0** hackathon submission: **SMB Cash-Flow
Copilot** (AI Innovation Sprint track). It is a Next.js app. This file captures the
hackathon brief, the locked project decision, and the build plan so work stays aligned
with the event's requirements.

Source: https://www.hacklabify.org/ (registration via https://hack2skill.com/event/hacklabify/)

## Project decision (LOCKED)

- **Track:** **AI Innovation Sprint** (of the 5 tracks — chosen for highest impact +
  creativity ceiling and best 2-day demo fit).
- **Project:** **SMB Cash-Flow Copilot** — an AI agent that predicts cash crunches for
  small businesses and acts to prevent them.
- **One-line pitch:** "Cash-flow problems kill ~82% of failed small businesses. Our AI
  forecasts the crunch weeks out and auto-drafts the invoice chases to avoid it."

### What it does (the demo flow)
1. Import invoices + expenses (seeded demo data + a live CSV upload).
2. AI **forecasts** a cash shortfall 30–60 days out and explains *why* on a dashboard.
3. AI **acts**: ranks which unpaid invoices to chase first and **auto-drafts** polite,
   escalating payment-reminder emails the owner approves with one click.
4. Plain-language weekly advisory: "defer expense X, chase invoices Y & Z → avoids a
   ₹N shortfall on <date>."

### Why it wins the rubric
- **Impact:** attacks the #1 cause of SMB failure; ROI is quantifiable (days-sales-
  outstanding ↓, shortfall avoided).
- **Creativity:** forecast **+ agentic action**, not just a dashboard or a chatbot.
- **Design:** one crisp dashboard + one-click approvals demos cleanly in a 2-min finale.
- **Execution:** fully buildable in 2 days on seeded data; every piece is demoable.

> Impact stat ("~82% of failed small businesses cite cash-flow problems", commonly
> attributed to a U.S. Bank study) is **used in the pitch — verify the source before
> putting it in the deck.**
>
> Backups considered (not chosen): AI Contract-Risk Reviewer; AI Voice-of-Customer engine.

## Event at a glance

- **HackLabify V1.0** — "Build. Connect. Innovate. Grow." First edition.
- **Format:** 2-day in-person hackathon (single sprint, idea → working demo-ready product).
- **Venue:** Master's Union, DLF Cyber Park, Udyog Vihar, Gurugram (Gurgaon), India.
- **Build days:** 1–2 August 2026.
- **Organizer:** HackLabify Org · Sillionona Technologies.
- **Partners:** GeeksforGeeks, Master's Union, MentorX (and others).
- **Team size:** 1–5 builders (solo allowed). **This is a solo entry** (Sankararao Seerapu).

## The core requirement (build to this)

> "We reward working prototypes that solve real problems." — useful over flashy.

The deliverable is a **working, demo-ready product** that solves a real problem. Bias
every technical decision toward: a runnable demo, clear problem framing, and something
presentable in a short finale slot — not scope that cannot ship in two days.

## Judging / evaluation

- Judges score **working prototypes on a rubric**; the org emphasizes "clear rubrics,
  transparent timelines, and feedback for every team" and "useful-over-flashy judging."
- Rubric dimensions to optimize for: **Impact**, **Creativity**, **Design**, **Execution**.
- **Two-stage process:** an online evaluation shortlists teams *before* the in-person
  build; shortlisted teams then build and present at the finale.

## Timeline (2026, all times IST)

| Phase | Dates |
|---|---|
| Registration | 15 Jun – 15 Jul |
| Team Formation | 15 Jun – 15 Jul |
| Online Evaluation | 16 Jul – 25 Jul (closes 5:00 PM) |
| Online Shortlist Announcement | by 31 Jul |
| Hackathon Day 1 | 01 Aug, 08:00 AM – 08:00 PM |
| Hackathon Day 2 | 02 Aug, 08:00 AM – 08:00 PM |
| Project Submission | 02 Aug, 05:00 – 06:00 PM |
| Finale + Closing Ceremony | 02 Aug, 06:00 – 08:00 PM |

> As of 2026-07-21 the event is in the **Online Evaluation** window (closes 25 Jul);
> shortlist lands by 31 Jul. Build first toward the online evaluation, then harden into
> the in-person demo for 1–2 Aug.

## Logistics (for build days)

- Bring: laptop, chargers, valid ID. Provided on-site: power, Wi-Fi, refreshments.
- Support channel: the HackLabify **WhatsApp community group**, plus Instagram / LinkedIn.

## Architecture — modular two tiers

**Backend owns all logic; frontend is pure UI.** They talk over HTTP.

**`backend/` — Python / FastAPI** (run: `cd backend && uv run main.py`, port 8000):
- `main.py` — app + CORS + routes: `GET /api/demo-data`, `POST /api/forecast`,
  `POST /api/advisory`, `POST /api/draft-email`.
- `forecast.py` — the cash-flow engine: learns per-customer payment delay from paid-invoice
  history (global fallback), best/expected/worst bands, what-if options
  (`chaseRecommended`/`deferNonEssential`), minimal chase set. `compute_forecast(data, options)`.
- `services.py` — AI advisory + email drafting (builds prompts, deterministic mock fallback).
- `llm.py` — Groq client (`has_key`, `llm_text`). `data.py` — seed. `models.py` — Pydantic
  contract. `format.py` — ₹ / date helpers. `pyproject.toml` — deps (uv).

**`src/` — Next.js / React** (run: `npm run dev`, port 3000):
- `app/page.tsx` — dashboard shell; fetches demo-data + forecast from the backend, holds
  what-if state, renders loading / backend-unreachable states.
- `lib/api.ts` — the **only** backend link: typed `fetchDemoData` / `fetchForecast` /
  `fetchAdvisory` / `draftEmail`. Base URL from `NEXT_PUBLIC_API_BASE` (default `:8000`).
- `lib/types.ts` — the shared API contract (mirrors the Pydantic models). `lib/csv.ts` —
  client-side CSV parse (input handling). `components/` — KPI cards, forecast chart (+band),
  advisory, what-if, learned-behaviour, invoice table. Tailwind v4, no component library.

**Design principle:** the forecast is transparent math that always runs; the LLM (Groq ·
Llama 3.3) only adds explanation + drafted emails, with a deterministic fallback when no
key. The frontend renders — it computes nothing.

## Build & Run (two services)

Both read the repo-root `.env.local`. Two terminals:

```bash
# 1) backend — Python API on :8000 (auto-installs deps)
cd backend && uv run main.py

# 2) frontend — Next.js UI on :3000
npm install          # first time
npm run dev
```

Open http://localhost:3000 (frontend needs the backend up). Other: `npm run build`,
`npm run lint`.

**AI setup:** free key at https://console.groq.com → `.env.local` as `GROQ_API_KEY=...`
(git-ignored; optional `GROQ_MODEL`). Without it, the backend returns deterministic mocks
so the app is always demoable.

**Two deadlines to build against:**
- **Online evaluation (closes 25 Jul):** a clickable prototype + pitch to get shortlisted.
- **Finale (1–2 Aug):** hardened, rehearsed 2-minute demo.

**MVP build order:** (1) dashboard shell + seeded data → (2) forecast chart with a
visible shortfall → (3) AI advisory panel → (4) ranked invoices + one-click drafted
email → (5) CSV upload that re-runs the forecast. Stretch: real email send, scenarios, auth.

**Status:** MVP (1)–(5) is built and verified (production build passes; forecast produces
the −₹20k/12-Aug crunch that chasing INV-1030 averts). Not tested against a live
`GROQ_API_KEY` — click through the real path once before the finale.

## Submission materials (`deck/`)

- `deck/build_pptx.py` — regenerates the pitch deck (edit this, not the `.pptx`). Run
  `uv run deck/build_pptx.py` (auto-installs deps via PEP 723; or `python3 deck/build_pptx.py`)
  → `deck/cash-flow-copilot.pptx` + `.pdf` (7 slides:
  title → problem → solution → live demo → how it works → rubric → built/roadmap/ask).
  Uses the copied `deck/pptx_builder.py` toolkit.
- `deck/DEMO_SCRIPT.md` — the rehearsed 2-minute finale walkthrough + online-eval video plan.
- Still TODO for the 25 Jul online gate: record the demo video, confirm the launchpad's
  exact submission format.
