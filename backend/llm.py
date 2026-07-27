"""Groq (open-source Llama 3.3) integration.

Every call is guarded: a bounded timeout, a couple of backoff retries for transient
errors, and structured logging of latency and failures. Callers always wrap the
call and fall back to a deterministic template, so a Groq outage degrades the
product, it never breaks it.
"""

import logging
import os
import time

log = logging.getLogger("cashflow.llm")

MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
TIMEOUT = float(os.getenv("GROQ_TIMEOUT", "20"))  # seconds per attempt
MAX_RETRIES = int(os.getenv("GROQ_MAX_RETRIES", "2"))  # extra attempts after the first


def has_key() -> bool:
    return bool(os.getenv("GROQ_API_KEY"))


def _client():
    from groq import Groq

    # We drive our own retry loop (for logging), so disable the SDK's.
    return Groq(api_key=os.environ["GROQ_API_KEY"], timeout=TIMEOUT, max_retries=0)


def _complete(messages, max_tokens: int, temperature: float, json_mode: bool = False) -> str:
    """Call Groq with timeout + backoff retries. Raises if every attempt fails."""
    kwargs = {"model": MODEL, "max_tokens": max_tokens, "temperature": temperature, "messages": messages}
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}

    last_err = None
    for attempt in range(MAX_RETRIES + 1):
        started = time.monotonic()
        try:
            resp = _client().chat.completions.create(**kwargs)
            log.info("groq ok model=%s attempt=%d %.0fms", MODEL, attempt, (time.monotonic() - started) * 1000)
            return resp.choices[0].message.content or ""
        except Exception as err:  # noqa: BLE001 — log, back off, retry, then surface
            last_err = err
            log.warning("groq attempt %d/%d failed: %s", attempt + 1, MAX_RETRIES + 1, err)
            if attempt < MAX_RETRIES:
                time.sleep(0.5 * (2**attempt))  # 0.5s, 1s, ...
    raise last_err  # type: ignore[misc]


def llm_from_text(prompt: str, doc_text: str, max_tokens: int = 400) -> str:
    """Structured extraction from document text — forces JSON output for reliability."""
    return _complete(
        [{"role": "user", "content": f"{prompt}\n\nINVOICE TEXT:\n{doc_text}"}],
        max_tokens,
        temperature=0,
        json_mode=True,
    )


def llm_text(system: str, user: str, max_tokens: int = 1024, temperature: float = 0.4) -> str:
    """Free-form generation (advisory, email drafts)."""
    return _complete(
        [{"role": "system", "content": system}, {"role": "user", "content": user}],
        max_tokens,
        temperature,
    ).strip()
