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


# ---- response models (enforce the outbound API contract) ----
class ForecastPoint(BaseModel):
    date: str
    balance: float
    balanceBest: float
    balanceWorst: float
    band: List[float]
    inflow: float
    outflow: float


class Shortfall(BaseModel):
    date: str
    amount: float


class RankedInvoice(BaseModel):
    id: str
    customer: str
    email: str
    amount: float
    issueDate: str
    dueDate: str
    status: str
    paidDate: Optional[str] = None
    expectedDate: str
    daysLate: int
    learnedDelay: Optional[int] = None
    collectProb: float
    recommended: bool
    avertsShortfall: bool


class LearnedDelay(BaseModel):
    customer: str
    avgDelayDays: int
    stdDays: int
    samples: int


class RecommendedChase(BaseModel):
    invoiceIds: List[str]
    broughtForward: float
    avertsShortfall: bool


class ForecastResult(BaseModel):
    points: List[ForecastPoint]
    openingBalance: float
    safetyBuffer: float
    horizonDays: int
    paymentDelayDays: int
    asOf: str
    minBalance: float
    minBalanceDate: str
    endingBalance: float
    totalInflow: float
    totalOutflow: float
    shortfall: Optional[Shortfall] = None
    outstandingTotal: float
    overdueTotal: float
    atRiskAmount: float
    collectionRate: float
    dso: int
    rankedInvoices: List[RankedInvoice]
    recommendedChase: RecommendedChase
    learnedDelays: List[LearnedDelay]
    options: ForecastOptions


class HealthResponse(BaseModel):
    status: str
    service: str
    llm: bool


class AdvisoryResponse(BaseModel):
    advisory: str
    source: str


class EmailResponse(BaseModel):
    subject: str
    body: str
    source: str


class ExtractResponse(BaseModel):
    customer: Optional[str] = None
    amount: Optional[float] = None
    dueDate: Optional[str] = None
    email: Optional[str] = None
    source: Optional[str] = None
    error: Optional[str] = None
