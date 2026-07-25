# Cash-Flow Copilot — Python/FastAPI backend image.
# For a Hugging Face Docker Space, deploy the contents of backend/ with this at the root.
# GROQ_API_KEY is injected at runtime as a Space secret (never baked in).

FROM python:3.12-slim
WORKDIR /app

# uv for fast installs
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

COPY pyproject.toml ./
RUN uv pip install --system fastapi "uvicorn>=0.30" "groq>=0.11" python-dotenv "pydantic>=2.7" "python-multipart>=0.0.9" "pypdf>=4.0"

COPY . .

# HF Spaces serve on 7860; main.py reads PORT.
ENV PORT=7860
EXPOSE 7860
CMD ["python", "main.py"]
