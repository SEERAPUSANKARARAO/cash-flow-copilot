"""Business services: turn a forecast into an AI advisory and draft reminder
emails. Uses Groq when a key is set, otherwise deterministic templates."""

import io
import json
import logging
import re

from forecast import compute_forecast
from format import inr, long_date
from llm import has_key, llm_from_text, llm_text
from models import BusinessData, DraftEmailRequest, ForecastOptions

log = logging.getLogger("cashflow.services")


# ---------------------------------------------------------------- advisory
def _summary(data: BusinessData, options: ForecastOptions) -> dict:
    f = compute_forecast(data, options)
    recommended = [
        {
            "id": i["id"],
            "customer": i["customer"],
            "amount": i["amount"],
            "expectedDate": i["expectedDate"],
            "daysLate": i["daysLate"],
            "avertsShortfall": i["avertsShortfall"],
        }
        for i in f["rankedInvoices"]
        if i["recommended"]
    ]
    deferrable = [
        {"label": e.label, "amount": e.amount, "date": e.date}
        for e in data.expenses
        if (not e.essential and e.date >= data.asOf)
    ]
    return {
        "businessName": data.businessName,
        "asOf": data.asOf,
        "openingBalance": data.openingBalance,
        "minBalance": f["minBalance"],
        "minBalanceDate": f["minBalanceDate"],
        "endingBalance": f["endingBalance"],
        "safetyBuffer": data.safetyBuffer,
        "shortfall": f["shortfall"],
        "overdueTotal": f["overdueTotal"],
        "outstandingTotal": f["outstandingTotal"],
        "dso": f["dso"],
        "recommended": recommended,
        "deferrableExpenses": deferrable,
        "broughtForward": f["recommendedChase"]["broughtForward"],
        "avertsShortfall": f["recommendedChase"]["avertsShortfall"],
    }


def _mock_advisory(d: dict) -> str:
    lines = []
    sf = d.get("shortfall")
    if sf:
        lines.append(
            f"⚠️ Heads up: at the current pace your cash dips to {inr(d['minBalance'])} on "
            f"{long_date(d['minBalanceDate'])} — that's {inr(sf['amount'])} below your "
            f"{inr(d['safetyBuffer'])} safety buffer."
        )
        chase = [r for r in d["recommended"] if r["avertsShortfall"]]
        if chase:
            names = " and ".join(f"{c['id']} ({c['customer']}, {inr(c['amount'])})" for c in chase)
            lines.append(
                f"Do this week: chase {names}. Pulling {inr(d['broughtForward'])} forward covers "
                f"the gap and keeps you above buffer."
            )
        if d["deferrableExpenses"]:
            e = d["deferrableExpenses"][0]
            lines.append(
                f'If a customer stalls, defer "{e["label"]}" ({inr(e["amount"])}) as a backup — '
                f"it's non-essential this cycle."
            )
    else:
        lines.append(
            f"✅ You're clear: cash stays above your {inr(d['safetyBuffer'])} buffer across the "
            f"horizon (low point {inr(d['minBalance'])} on {long_date(d['minBalanceDate'])})."
        )
        if d["overdueTotal"] > 0:
            lines.append(
                f"Still worth doing: collect the {inr(d['overdueTotal'])} in overdue invoices to "
                f"rebuild your runway."
            )
    lines.append(
        f"Receivables: {inr(d['overdueTotal'])} overdue, {inr(d['outstandingTotal'])} outstanding · "
        f"DSO ≈ {d['dso']} days."
    )
    return "\n\n".join(lines)


def advisory(data: BusinessData, options: ForecastOptions) -> dict:
    d = _summary(data, options)
    if not has_key():
        return {"advisory": _mock_advisory(d), "source": "mock"}
    try:
        system = (
            "You are a sharp, practical cash-flow advisor for a small business owner in India. "
            "Write a short weekly advisory (max ~90 words) in plain language — no jargon. "
            "Lead with the single most important action. Reference specific invoice IDs, customers, "
            "amounts (in ₹) and dates from the data. Be direct and calm, not alarmist. "
            "Use at most 3 short paragraphs; no headings, no markdown lists."
        )
        sf = d["shortfall"]
        rec_str = "; ".join(
            f"{r['id']}/{r['customer']}/{inr(r['amount'])}/expected {r['expectedDate']}/"
            f"{r['daysLate']}d late{'/averts shortfall' if r['avertsShortfall'] else ''}"
            for r in d["recommended"]
        ) or "none"
        defer_str = "; ".join(
            f"{e['label']}/{inr(e['amount'])}/{e['date']}" for e in d["deferrableExpenses"]
        ) or "none"
        user = (
            f"Business: {d['businessName']}. As of {d['asOf']}.\n"
            f"Opening cash {inr(d['openingBalance'])}, safety buffer {inr(d['safetyBuffer'])}.\n"
            f"Projected low point: {inr(d['minBalance'])} on {d['minBalanceDate']}. "
            f"Ending: {inr(d['endingBalance'])}.\n"
            + (f"SHORTFALL: {inr(sf['amount'])} below buffer on {sf['date']}.\n" if sf else "No shortfall — stays above buffer.\n")
            + f"Overdue receivables {inr(d['overdueTotal'])}, outstanding {inr(d['outstandingTotal'])}, DSO ~{d['dso']} days.\n"
            f"Recommended to chase: {rec_str}.\n"
            f"Chasing them brings {inr(d['broughtForward'])} forward "
            f"({'closes the gap' if d['avertsShortfall'] else 'helps but may not fully close it'}).\n"
            f"Deferrable expenses: {defer_str}."
        )
        return {"advisory": llm_text(system, user, 600, 0.4), "source": "groq"}
    except Exception as err:
        log.warning("advisory: LLM failed, using mock: %s", err)
        return {"advisory": _mock_advisory(d), "source": "mock"}


# ---------------------------------------------------------------- draft email
def _mock_email(req: DraftEmailRequest) -> dict:
    inv = req.invoice
    business, tone = req.businessName, req.tone
    amt, due, late, cust = inr(inv.amount), long_date(inv.dueDate), inv.daysLate, inv.customer
    if tone == "final":
        return {
            "subject": f"Final reminder — invoice {inv.id} ({amt}) now {late} days overdue",
            "body": (
                f"Dear {cust},\n\nDespite our earlier reminders, invoice {inv.id} for {amt}, due on {due}, "
                f"remains unpaid — now {late} days overdue.\n\nWe'd like to resolve this amicably. Please arrange "
                f"payment within 3 working days, or reply so we can agree a plan. If it helps, we're happy to share "
                f"payment details again.\n\nThank you for your prompt attention.\n\nRegards,\n{business}"
            ),
        }
    if tone == "firm":
        return {
            "subject": f"Reminder — invoice {inv.id} ({amt}) is overdue",
            "body": (
                f"Hi {cust},\n\nA quick follow-up: invoice {inv.id} for {amt} was due on {due} and is now "
                f"{late} days past due.\n\nCould you let us know when we can expect payment? If it's already on its "
                f"way, please ignore this. Happy to resend the invoice or payment details if useful.\n\nThanks so much,\n{business}"
            ),
        }
    return {
        "subject": f"Gentle reminder — invoice {inv.id} ({amt})",
        "body": (
            f"Hi {cust},\n\nHope you're well! Just a friendly nudge that invoice {inv.id} for {amt} (due {due}) is "
            f"still showing as unpaid on our side.\n\nWould you be able to take a look when you get a moment? Let me "
            f"know if you need anything from us to process it.\n\nWarm regards,\n{business}"
        ),
    }


def _parse_subject_body(text: str) -> dict:
    m = re.search(r"subject\s*:\s*(.+)", text, re.IGNORECASE)
    if m:
        return {"subject": m.group(1).strip(), "body": text[m.end():].strip() or text}
    first, _, rest = text.partition("\n")
    return {"subject": first.strip(), "body": rest.strip() or text}


# ---------------------------------------------------------------- read an invoice file
_EXTRACT_PROMPT = (
    "You are reading a business invoice. Extract these fields and return ONLY a JSON object "
    "(no prose, no markdown fences): "
    '{"customer": the name of the client/company who owes the money (the bill-to / payer, '
    "NOT the vendor issuing the invoice), "
    '"amount": the final total amount due as a plain number — no currency symbol, no thousands '
    "separators, no trailing /-. Amounts often use the INDIAN numbering system where the last "
    'three digits are one group and higher digits are grouped in pairs, e.g. "2,45,000" = 245000 '
    'and "1,20,00,000" = 12000000 (one crore twenty lakh); return the complete integer value. '
    "If there is a subtotal, tax/GST and a total, use the final total (grand total). "
    '"dueDate": the payment due date as "yyyy-mm-dd" (convert from any format). If only payment '
    'terms like "Net 30" are given, add that many days to the invoice/issue date. Use null if '
    "neither a due date nor terms are present. "
    '"email": the payer\'s email address or null}. '
    "If a field is genuinely unclear, use null."
)


def _parse_json(text: str) -> dict:
    try:
        return json.loads(text)
    except Exception:
        s, e = text.find("{"), text.rfind("}")
        if 0 <= s < e:
            try:
                return json.loads(text[s : e + 1])
            except Exception:
                pass
    return {}


def _num(v) -> float | None:
    if v in (None, ""):
        return None
    try:
        return float(re.sub(r"[^0-9.]", "", str(v)))
    except Exception:
        return None


def _fields_from_text(text: str) -> dict:
    d = _parse_json(llm_from_text(_EXTRACT_PROMPT, text[:6000]))
    return {
        "customer": (str(d.get("customer")).strip() if d.get("customer") else None),
        "amount": _num(d.get("amount")),
        "dueDate": (d.get("dueDate") or None),
        "email": (d.get("email") or None),
        "source": "groq",
    }


def extract_from_text(text: str) -> dict:
    """Extract invoice fields from raw text (e.g. OCR'd from a photo, client-side)."""
    if not has_key():
        return {"error": "Reading invoices needs a Groq API key (set GROQ_API_KEY)."}
    if not (text or "").strip():
        return {"error": "No text found — try a clearer photo, or a PDF."}
    try:
        return _fields_from_text(text)
    except Exception as err:
        log.warning("extract_from_text failed: %s", err)
        return {"error": "Could not read the invoice. Please enter it manually."}


def extract_invoice(content: bytes, content_type: str, filename: str) -> dict:
    """Read an uploaded PDF invoice and extract the key fields. (Photos are OCR'd
    in the browser and sent to extract_from_text.)"""
    if not has_key():
        return {"error": "Reading invoices needs a Groq API key (set GROQ_API_KEY)."}

    fn = (filename or "").lower()
    ct = (content_type or "").lower()
    is_pdf = "pdf" in ct or fn.endswith(".pdf")

    if not is_pdf:
        return {"error": "Upload a PDF here; for photos use the Scan button (read in-browser)."}
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(content))
        text = "\n".join((p.extract_text() or "") for p in reader.pages).strip()
        if not text:
            return {"error": "Couldn't read text from this PDF (looks scanned — try a photo)."}
        return _fields_from_text(text)
    except Exception as err:
        log.warning("extract_invoice failed: %s", err)
        return {"error": "Could not read the PDF. Please enter it manually."}


def draft_email(req: DraftEmailRequest) -> dict:
    if not has_key():
        return {**_mock_email(req), "source": "mock"}
    try:
        tone_guide = {
            "friendly": "warm and light — a first gentle nudge, assume good faith",
            "firm": "polite but clearer — a second follow-up that asks for a payment date",
            "final": "professional and firm — a final reminder with a clear deadline, still courteous",
        }
        inv = req.invoice
        system = (
            "You draft short payment-reminder emails for a small business in India. "
            "Return the email as 'Subject: <line>' on the first line, then a blank line, then the body. "
            "Keep it under 130 words, courteous, and specific. Sign off with the business name. "
            "No markdown, no placeholders like [amount] — use the real values given."
        )
        user = (
            f"From: {req.businessName}\n"
            f"To customer: {inv.customer} <{inv.email}>\n"
            f"Invoice {inv.id} for {inr(inv.amount)}, due {long_date(inv.dueDate)}, currently {inv.daysLate} "
            f"days late (status: {inv.status}).\n"
            f"Tone: {tone_guide.get(req.tone, tone_guide['friendly'])}."
        )
        return {**_parse_subject_body(llm_text(system, user, 500, 0.6)), "source": "groq"}
    except Exception as err:
        log.warning("draft-email: LLM failed, using mock: %s", err)
        return {**_mock_email(req), "source": "mock"}
