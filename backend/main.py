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
    POST /api/extract-invoice  (PDF upload) -> extracted invoice fields
    POST /api/extract-text     { text } -> extracted invoice fields
"""

import logging
import os
import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Share the same key/config as the frontend (repo-root .env.local).
load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
log = logging.getLogger("cashflow.api")

import services  # noqa: E402
from data import seed_data  # noqa: E402
from forecast import compute_forecast  # noqa: E402
from llm import has_key  # noqa: E402
from models import (  # noqa: E402
    AdvisoryRequest,
    AdvisoryResponse,
    BusinessData,
    DraftEmailRequest,
    EmailResponse,
    ExtractResponse,
    ExtractTextRequest,
    ForecastRequest,
    ForecastResult,
    HealthResponse,
)

MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(8 * 1024 * 1024)))  # 8 MB

app = FastAPI(title="Cash-Flow Copilot API", version="1.1.0")

# CORS: explicit allowlist (env CORS_ORIGINS, comma-separated) instead of "*".
# Defaults to local dev; a regex also permits the usual demo-deploy hosts so the
# hosted frontend works without extra config. We use no cookies, so credentials off.
_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()] or [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_origin_regex=r"https://.*\.(hf\.space|vercel\.app|netlify\.app)",
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.middleware("http")
async def timing(request: Request, call_next):
    started = time.monotonic()
    response = await call_next(request)
    ms = (time.monotonic() - started) * 1000
    log.info("%s %s -> %d %.0fms", request.method, request.url.path, response.status_code, ms)
    return response


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    log.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"error": "Something went wrong. Please try again."})


@app.get("/", response_model=HealthResponse)
def health():
    return {"status": "ok", "service": "cash-flow-copilot", "llm": has_key()}


@app.get("/api/demo-data", response_model=BusinessData)
def demo_data():
    return seed_data


@app.post("/api/forecast", response_model=ForecastResult)
def forecast(req: ForecastRequest):
    return compute_forecast(req.data, req.options)


@app.post("/api/advisory", response_model=AdvisoryResponse)
def advisory(req: AdvisoryRequest):
    return services.advisory(req.data, req.options)


@app.post("/api/draft-email", response_model=EmailResponse)
def draft_email(req: DraftEmailRequest):
    return services.draft_email(req)


@app.post("/api/extract-invoice", response_model=ExtractResponse)
async def extract_invoice(file: UploadFile = File(...)):
    content = await file.read(MAX_UPLOAD_BYTES + 1)  # cap memory: read at most limit+1
    if len(content) > MAX_UPLOAD_BYTES:
        return {"error": f"File too large (max {MAX_UPLOAD_BYTES // (1024 * 1024)} MB)."}
    return services.extract_invoice(content, file.content_type or "", file.filename or "")


@app.post("/api/extract-text", response_model=ExtractResponse)
def extract_text(req: ExtractTextRequest):
    return services.extract_from_text(req.text)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
