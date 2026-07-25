"""Cash-Flow Copilot — Python/FastAPI backend.

Owns ALL server logic: the forecast engine, the demo data, and the AI advisory +
email drafting. The Next.js frontend is pure UI and talks to this over HTTP.

Run:
    cd backend && uv run main.py        # http://localhost:8000  (auto-installs deps)

Endpoints:
    GET  /                 health + whether the LLM key is configured
    GET  /api/demo-data    the seeded BusinessData
    POST /api/forecast     { data, options } -> full forecast result
    POST /api/advisory     { data, options } -> AI weekly advisory
    POST /api/draft-email  { businessName, tone, invoice } -> drafted reminder
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware

# Share the same key/config as the frontend (repo-root .env.local).
load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")

import services  # noqa: E402
from data import seed_data  # noqa: E402
from forecast import compute_forecast  # noqa: E402
from llm import has_key  # noqa: E402
from models import (  # noqa: E402
    AdvisoryRequest,
    DraftEmailRequest,
    ExtractTextRequest,
    ForecastRequest,
)

app = FastAPI(title="Cash-Flow Copilot API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # demo: allow the Next.js frontend from any origin
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health():
    return {"status": "ok", "service": "cash-flow-copilot", "llm": has_key()}


@app.get("/api/demo-data")
def demo_data():
    return seed_data.model_dump()


@app.post("/api/forecast")
def forecast(req: ForecastRequest):
    return compute_forecast(req.data, req.options)


@app.post("/api/advisory")
def advisory(req: AdvisoryRequest):
    return services.advisory(req.data, req.options)


@app.post("/api/draft-email")
def draft_email(req: DraftEmailRequest):
    return services.draft_email(req)


@app.post("/api/extract-invoice")
async def extract_invoice(file: UploadFile = File(...)):
    content = await file.read()
    return services.extract_invoice(content, file.content_type or "", file.filename or "")


@app.post("/api/extract-text")
def extract_text(req: ExtractTextRequest):
    return services.extract_from_text(req.text)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
