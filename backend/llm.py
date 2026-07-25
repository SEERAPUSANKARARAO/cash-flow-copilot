"""Groq (open-source Llama 3.3) integration. Falls back gracefully — callers
check has_key() and use a deterministic template when no key is configured."""

import os

MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")


def has_key() -> bool:
    return bool(os.getenv("GROQ_API_KEY"))


def llm_text(system: str, user: str, max_tokens: int = 1024, temperature: float = 0.4) -> str:
    from groq import Groq

    client = Groq(api_key=os.environ["GROQ_API_KEY"])
    resp = client.chat.completions.create(
        model=MODEL,
        max_tokens=max_tokens,
        temperature=temperature,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return (resp.choices[0].message.content or "").strip()
