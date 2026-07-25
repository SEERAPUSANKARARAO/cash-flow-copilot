# /// script
# requires-python = ">=3.10"
# dependencies = ["fastapi>=0.115", "uvicorn>=0.30", "groq>=0.11", "python-dotenv>=1.0"]
# ///
"""Optional Python (FastAPI) backend for Cash-Flow Copilot.

Serves the two AI endpoints — /api/advisory and /api/draft-email — with the exact
same request/response shape as the built-in Next.js API routes, so the React
frontend can use either without changing the UI. Uses Groq (open-source Llama 3.3)
when GROQ_API_KEY is set, otherwise a deterministic template fallback.

Run (recommended — auto-installs deps in an isolated env):
    uv run backend/main.py

Then point the frontend at it:
    NEXT_PUBLIC_API_BASE=http://localhost:8000   (in .env.local)

The forecast math stays client-side in the Next.js app; this backend only does
the language tasks (advisory + email drafting).
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Body, FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Reuse the same key/config as the Next.js app (repo-root .env.local).
load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")

MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")


def has_key() -> bool:
    return bool(os.getenv("GROQ_API_KEY"))


# ---------------------------------------------------------------- formatting
def inr(n: float) -> str:
    """Indian-grouped rupee string: 380000 -> ₹3,80,000."""
    neg = n < 0
    x = str(abs(int(round(n))))
    if len(x) > 3:
        last3, rest = x[-3:], x[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        x = ",".join(parts) + "," + last3
    return ("-" if neg else "") + "₹" + x


_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
           "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def long_date(iso: str) -> str:
    """2026-08-12 -> 12 Aug 2026."""
    try:
        y, m, d = iso.split("-")
        return f"{int(d)} {_MONTHS[int(m) - 1]} {y}"
    except Exception:
        return iso


# ---------------------------------------------------------------- LLM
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


# ---------------------------------------------------------------- app
app = FastAPI(title="Cash-Flow Copilot API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # demo: allow the Next.js frontend from any origin
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health():
    return {"status": "ok", "service": "cash-flow-copilot", "llm": has_key()}


# ---------------------------------------------------------------- advisory
def mock_advisory(d: dict) -> str:
    lines: list[str] = []
    sf = d.get("shortfall")
    recommended = d.get("recommended") or []
    deferrable = d.get("deferrableExpenses") or []
    if sf:
        lines.append(
            f"⚠️ Heads up: at the current pace your cash dips to "
            f"{inr(d['minBalance'])} on {long_date(d['minBalanceDate'])} — that's "
            f"{inr(sf['amount'])} below your {inr(d['safetyBuffer'])} safety buffer."
        )
        chase = [r for r in recommended if r.get("avertsShortfall")]
        if chase:
            names = " and ".join(
                f"{c['id']} ({c['customer']}, {inr(c['amount'])})" for c in chase
            )
            lines.append(
                f"Do this week: chase {names}. Pulling {inr(d['broughtForward'])} "
                f"forward covers the gap and keeps you above buffer."
            )
        if deferrable:
            e = deferrable[0]
            lines.append(
                f'If a customer stalls, defer "{e["label"]}" ({inr(e["amount"])}) '
                f"as a backup — it's non-essential this cycle."
            )
    else:
        lines.append(
            f"✅ You're clear: cash stays above your {inr(d['safetyBuffer'])} buffer "
            f"across the horizon (low point {inr(d['minBalance'])} on "
            f"{long_date(d['minBalanceDate'])})."
        )
        if d.get("overdueTotal", 0) > 0:
            lines.append(
                f"Still worth doing: collect the {inr(d['overdueTotal'])} in overdue "
                f"invoices to rebuild your runway."
            )
    lines.append(
        f"Receivables: {inr(d['overdueTotal'])} overdue, {inr(d['outstandingTotal'])} "
        f"outstanding · DSO ≈ {d['dso']} days."
    )
    return "\n\n".join(lines)


@app.post("/api/advisory")
def advisory(d: dict = Body(...)):
    if not has_key():
        return {"advisory": mock_advisory(d), "source": "mock"}
    try:
        system = (
            "You are a sharp, practical cash-flow advisor for a small business owner in India. "
            "Write a short weekly advisory (max ~90 words) in plain language — no jargon. "
            "Lead with the single most important action. Reference specific invoice IDs, customers, "
            "amounts (in ₹) and dates from the data. Be direct and calm, not alarmist. "
            "Use at most 3 short paragraphs; no headings, no markdown lists."
        )
        sf = d.get("shortfall")
        rec = d.get("recommended") or []
        deferrable = d.get("deferrableExpenses") or []
        rec_str = "; ".join(
            f"{r['id']}/{r['customer']}/{inr(r['amount'])}/expected {r['expectedDate']}/"
            f"{r['daysLate']}d late{'/averts shortfall' if r.get('avertsShortfall') else ''}"
            for r in rec
        ) or "none"
        defer_str = "; ".join(
            f"{e['label']}/{inr(e['amount'])}/{e['date']}" for e in deferrable
        ) or "none"
        user = (
            f"Business: {d['businessName']}. As of {d['asOf']}.\n"
            f"Opening cash {inr(d['openingBalance'])}, safety buffer {inr(d['safetyBuffer'])}.\n"
            f"Projected low point: {inr(d['minBalance'])} on {d['minBalanceDate']}. "
            f"Ending: {inr(d['endingBalance'])}.\n"
            + (
                f"SHORTFALL: {inr(sf['amount'])} below buffer on {sf['date']}.\n"
                if sf else "No shortfall — stays above buffer.\n"
            )
            + f"Overdue receivables {inr(d['overdueTotal'])}, outstanding "
            f"{inr(d['outstandingTotal'])}, DSO ~{d['dso']} days.\n"
            f"Recommended to chase: {rec_str}.\n"
            f"Chasing them brings {inr(d['broughtForward'])} forward "
            f"({'closes the gap' if d.get('avertsShortfall') else 'helps but may not fully close it'}).\n"
            f"Deferrable expenses: {defer_str}."
        )
        return {"advisory": llm_text(system, user, 600, 0.4), "source": "groq"}
    except Exception as err:  # never break the demo
        print("advisory: LLM call failed, using mock:", err)
        return {"advisory": mock_advisory(d), "source": "mock"}


# ---------------------------------------------------------------- draft email
def mock_email(d: dict) -> dict:
    inv = d["invoice"]
    business = d["businessName"]
    tone = d.get("tone", "friendly")
    amt = inr(inv["amount"])
    due = long_date(inv["dueDate"])
    late = inv["daysLate"]
    cust = inv["customer"]
    if tone == "final":
        return {
            "subject": f"Final reminder — invoice {inv['id']} ({amt}) now {late} days overdue",
            "body": (
                f"Dear {cust},\n\n"
                f"Despite our earlier reminders, invoice {inv['id']} for {amt}, due on {due}, "
                f"remains unpaid — now {late} days overdue.\n\n"
                f"We'd like to resolve this amicably. Please arrange payment within 3 working days, "
                f"or reply so we can agree a plan. If it helps, we're happy to share payment details again.\n\n"
                f"Thank you for your prompt attention.\n\nRegards,\n{business}"
            ),
        }
    if tone == "firm":
        return {
            "subject": f"Reminder — invoice {inv['id']} ({amt}) is overdue",
            "body": (
                f"Hi {cust},\n\n"
                f"A quick follow-up: invoice {inv['id']} for {amt} was due on {due} and is now "
                f"{late} days past due.\n\n"
                f"Could you let us know when we can expect payment? If it's already on its way, "
                f"please ignore this. Happy to resend the invoice or payment details if useful.\n\n"
                f"Thanks so much,\n{business}"
            ),
        }
    return {
        "subject": f"Gentle reminder — invoice {inv['id']} ({amt})",
        "body": (
            f"Hi {cust},\n\n"
            f"Hope you're well! Just a friendly nudge that invoice {inv['id']} for {amt} "
            f"(due {due}) is still showing as unpaid on our side.\n\n"
            f"Would you be able to take a look when you get a moment? Let me know if you need "
            f"anything from us to process it.\n\n"
            f"Warm regards,\n{business}"
        ),
    }


def parse_subject_body(text: str) -> dict:
    import re

    m = re.search(r"subject\s*:\s*(.+)", text, re.IGNORECASE)
    if m:
        subject = m.group(1).strip()
        body = text[m.end():].strip()
        return {"subject": subject, "body": body or text}
    first, _, rest = text.partition("\n")
    return {"subject": first.strip(), "body": rest.strip() or text}


@app.post("/api/draft-email")
def draft_email(d: dict = Body(...)):
    if not has_key():
        return {**mock_email(d), "source": "mock"}
    try:
        tone = d.get("tone", "friendly")
        tone_guide = {
            "friendly": "warm and light — a first gentle nudge, assume good faith",
            "firm": "polite but clearer — a second follow-up that asks for a payment date",
            "final": "professional and firm — a final reminder with a clear deadline, still courteous",
        }
        inv = d["invoice"]
        system = (
            "You draft short payment-reminder emails for a small business in India. "
            "Return the email as 'Subject: <line>' on the first line, then a blank line, then the body. "
            "Keep it under 130 words, courteous, and specific. Sign off with the business name. "
            "No markdown, no placeholders like [amount] — use the real values given."
        )
        user = (
            f"From: {d['businessName']}\n"
            f"To customer: {inv['customer']} <{inv['email']}>\n"
            f"Invoice {inv['id']} for {inr(inv['amount'])}, due {long_date(inv['dueDate'])}, "
            f"currently {inv['daysLate']} days late (status: {inv['status']}).\n"
            f"Tone: {tone_guide.get(tone, tone_guide['friendly'])}."
        )
        text = llm_text(system, user, 500, 0.6)
        return {**parse_subject_body(text), "source": "groq"}
    except Exception as err:
        print("draft-email: LLM call failed, using mock:", err)
        return {**mock_email(d), "source": "mock"}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
