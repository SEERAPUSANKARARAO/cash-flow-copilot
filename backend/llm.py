"""Groq (open-source Llama 3.3) integration. Falls back gracefully — callers
check has_key() and use a deterministic template when no key is configured."""

import os

MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
# Multimodal model for reading invoice photos (Llama 4 Scout on Groq).
VISION_MODEL = os.getenv("GROQ_VISION_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")


def has_key() -> bool:
    return bool(os.getenv("GROQ_API_KEY"))


def _client():
    from groq import Groq

    return Groq(api_key=os.environ["GROQ_API_KEY"])


def llm_from_text(prompt: str, doc_text: str, max_tokens: int = 400) -> str:
    """Extract from plain text (e.g. a PDF's text) — returns the model's raw reply."""
    resp = _client().chat.completions.create(
        model=MODEL,
        max_tokens=max_tokens,
        temperature=0,
        messages=[{"role": "user", "content": f"{prompt}\n\nINVOICE TEXT:\n{doc_text}"}],
    )
    return resp.choices[0].message.content or "{}"


def llm_from_image(prompt: str, image_data_url: str, max_tokens: int = 400) -> str:
    """Extract from an image (invoice photo) via the vision model."""
    resp = _client().chat.completions.create(
        model=VISION_MODEL,
        max_tokens=max_tokens,
        temperature=0,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": image_data_url}},
                ],
            }
        ],
    )
    return resp.choices[0].message.content or "{}"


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
