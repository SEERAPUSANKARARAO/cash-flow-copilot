---
title: Cash-Flow Copilot API
emoji: 💸
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# Cash-Flow Copilot — Backend API

Python / FastAPI backend for **Cash-Flow Copilot** — the deterministic cash-flow
forecast engine plus the AI advisory + invoice-reading endpoints. The Next.js
frontend calls this over HTTP.

This Space runs the container defined by the `Dockerfile` (port 7860).

## Endpoints
- `GET  /` — health + whether the LLM key is configured
- `GET  /api/demo-data` — seeded demo business
- `POST /api/forecast` — full forecast result
- `POST /api/advisory` — AI weekly advisory
- `POST /api/draft-email` — drafted reminder email
- `POST /api/extract-invoice` / `POST /api/extract-text` — read an invoice

## Config (Space secrets)
- `GROQ_API_KEY` — enables live AI (Groq · Llama 3.3). Without it, the backend
  returns deterministic templates, so every feature still works.
- `CORS_ORIGINS` — comma-separated allowlist of frontend origins.

Source: https://github.com/SEERAPUSANKARARAO/cash-flow-copilot
