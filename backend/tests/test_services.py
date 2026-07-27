"""Services must degrade gracefully with NO LLM key — deterministic templates."""

import pytest

import services
from data import seed_data
from models import DraftEmailRequest, ForecastOptions, InvoiceLite


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    """Force the offline path so these tests are hermetic (no network)."""
    monkeypatch.delenv("GROQ_API_KEY", raising=False)


def test_advisory_uses_mock_and_mentions_the_action():
    out = services.advisory(seed_data, ForecastOptions())
    assert out["source"] == "mock"
    # It should name the recommended chase (Vertex / INV-1030) and the buffer.
    assert "INV-1030" in out["advisory"]
    assert "buffer" in out["advisory"].lower()


def test_advisory_no_shortfall_path():
    # Deferring + chasing removes the crunch -> the "you're clear" branch.
    safe = services.advisory(seed_data, ForecastOptions(chaseRecommended=True, deferNonEssential=True))
    assert safe["source"] == "mock"
    assert "clear" in safe["advisory"].lower() or "above" in safe["advisory"].lower()


def _req(tone):
    inv = InvoiceLite(
        id="INV-1012", customer="Acme Retail", email="a@acme.in",
        amount=180000, dueDate="2026-07-05", daysLate=22, status="overdue",
    )
    return DraftEmailRequest(businessName="Rangoli Interiors", tone=tone, invoice=inv)


@pytest.mark.parametrize("tone", ["friendly", "firm", "final"])
def test_draft_email_tones(tone):
    out = services.draft_email(_req(tone))
    assert out["source"] == "mock"
    assert out["subject"] and out["body"]
    assert "INV-1012" in out["subject"]
    assert "Rangoli Interiors" in out["body"]


def test_email_tones_actually_differ():
    subjects = {t: services.draft_email(_req(t))["subject"] for t in ("friendly", "firm", "final")}
    assert len(set(subjects.values())) == 3  # each tone is distinct


def test_extract_without_key_is_a_clear_error():
    out = services.extract_from_text("some invoice text")
    assert "error" in out and "Groq" in out["error"]


def test_extract_pdf_without_key_is_a_clear_error():
    out = services.extract_invoice(b"%PDF-1.4 fake", "application/pdf", "x.pdf")
    assert "error" in out
