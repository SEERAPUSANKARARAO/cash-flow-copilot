"""API contract — routes wire up, response_model validates the shape (a 200 means
the outbound payload matched the Pydantic contract), and guards behave."""

import pytest
from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)


def test_health():
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_demo_data_is_valid_business_data():
    r = client.get("/api/demo-data")
    assert r.status_code == 200
    body = r.json()
    assert body["businessName"] == "Rangoli Interiors Pvt Ltd"
    assert len(body["invoices"]) > 0


def test_forecast_contract():
    data = client.get("/api/demo-data").json()
    r = client.post("/api/forecast", json={"data": data, "options": {}})
    assert r.status_code == 200  # response_model=ForecastResult validated it
    body = r.json()
    assert body["minBalance"] == -20000.0
    assert body["recommendedChase"]["invoiceIds"] == ["INV-1030"]
    assert "atRiskAmount" in body and "collectionRate" in body


def test_advisory_contract():
    data = client.get("/api/demo-data").json()
    r = client.post("/api/advisory", json={"data": data, "options": {}})
    assert r.status_code == 200
    assert r.json()["source"] == "mock"  # no key -> deterministic


def test_draft_email_contract():
    r = client.post(
        "/api/draft-email",
        json={
            "businessName": "Rangoli Interiors",
            "tone": "firm",
            "invoice": {
                "id": "INV-1012", "customer": "Acme", "email": "a@acme.in",
                "amount": 180000, "dueDate": "2026-07-05", "daysLate": 22, "status": "overdue",
            },
        },
    )
    assert r.status_code == 200
    assert r.json()["subject"]


def test_bad_forecast_request_is_422():
    r = client.post("/api/forecast", json={"data": {"businessName": "x"}})  # missing fields
    assert r.status_code == 422  # Pydantic input validation


def test_upload_size_cap(monkeypatch):
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 10)
    r = client.post(
        "/api/extract-invoice",
        files={"file": ("big.pdf", b"x" * 50, "application/pdf")},
    )
    assert r.status_code == 200
    assert "too large" in r.json()["error"].lower()


def test_extract_text_without_key_errors():
    r = client.post("/api/extract-text", json={"text": "invoice"})
    assert r.status_code == 200
    assert "error" in r.json()
