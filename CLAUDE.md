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

## Architecture

Single Next.js (App Router) app — UI and API routes in one project.

- `src/app/page.tsx` — the dashboard (client-driven).
- `src/app/api/advisory/` — AI weekly advisory endpoint (LLM via Groq, with a
  deterministic mock fallback when `GROQ_API_KEY` is absent so the demo never breaks).
- `src/lib/llm.ts` — the single LLM integration point (Groq SDK, open-source Llama 3.3).
  Swap providers here without touching the forecast engine or UI.
- `backend/main.py` — OPTIONAL Python/FastAPI backend exposing the same two AI endpoints
  (same request/response shape + Groq/mock logic). Run with `uv run backend/main.py`
  (port 8000). The frontend uses it only when `NEXT_PUBLIC_API_BASE` is set (via
  `src/lib/api.ts`); unset = built-in Next.js routes (default). Both are kept working.
- `src/app/api/draft-email/` — AI invoice-reminder email drafting (same fallback pattern).
- `src/lib/forecast.ts` — **pure** cash-flow projection engine (no I/O). The analytical
  heart: learns each customer's payment delay from paid-invoice history (global fallback),
  projects best/expected/worst confidence bands, supports what-if options
  (`chaseRecommended` / `deferNonEssential`), and finds the minimal set of invoices to
  chase. Takes `computeForecast(data, options)`.
- `src/lib/data.ts` — seeded demo dataset (invoices + expenses) + TypeScript types.
- `src/lib/csv.ts` — CSV parsing for the live-upload path.
- `src/components/` — dashboard UI (KPI cards, forecast chart, invoice table, advisory
  panel). Hand-built with Tailwind v4 (no component library, to avoid version friction).

**Design principle:** the AI *augments* a deterministic engine — the forecast math is
pure and always works; the LLM (Groq · Llama 3.3) adds explanation + drafted actions on
top. If the API is down, the app still fully functions on the mock fallback. Never demo
on uncertain state.

## Build & Run

```bash
npm install          # install dependencies (first time)
npm run dev          # dev server at http://localhost:3000
npm run build        # production build (run before demo to catch errors)
npm start            # serve the production build
npm run lint         # eslint
```

**AI setup (optional but recommended for the real demo):** get a free key at
https://console.groq.com and put it in `.env.local` as `GROQ_API_KEY=...` (git-ignored;
optional `GROQ_MODEL` overrides the default `llama-3.3-70b-versatile`). Without it, AI
endpoints return the deterministic mock so the app is always demoable.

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
