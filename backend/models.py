"""Pydantic models — the API contract shared with the frontend."""

from typing import List, Literal, Optional

from pydantic import BaseModel

InvoiceStatus = Literal["paid", "outstanding", "overdue"]
Tone = Literal["friendly", "firm", "final"]


class Invoice(BaseModel):
    id: str
    customer: str
    email: str
    amount: float
    issueDate: str
    dueDate: str
    status: InvoiceStatus
    paidDate: Optional[str] = None


class Expense(BaseModel):
    id: str
    label: str
    category: str
    amount: float
    date: str
    essential: bool


class BusinessData(BaseModel):
    businessName: str
    currency: str
    openingBalance: float
    asOf: str
    safetyBuffer: float
    paymentDelayDays: int
    paymentDelaySpreadDays: int
    horizonDays: int
    invoices: List[Invoice]
    expenses: List[Expense]


class ForecastOptions(BaseModel):
    chaseRecommended: bool = False
    deferNonEssential: bool = False


class ForecastRequest(BaseModel):
    data: BusinessData
    options: ForecastOptions = ForecastOptions()


class AdvisoryRequest(BaseModel):
    data: BusinessData
    options: ForecastOptions = ForecastOptions()


class InvoiceLite(BaseModel):
    id: str
    customer: str
    email: str
    amount: float
    dueDate: str
    daysLate: int
    status: str


class DraftEmailRequest(BaseModel):
    businessName: str
    tone: Tone = "friendly"
    invoice: InvoiceLite


class ExtractTextRequest(BaseModel):
    text: str
