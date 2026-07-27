// Shared types = the API contract with the Python backend. The frontend holds
// NO business logic — only these shapes and the UI that renders them.

export type InvoiceStatus = "paid" | "outstanding" | "overdue";
export type Tone = "friendly" | "firm" | "final";

export interface Invoice {
  id: string;
  customer: string;
  email: string;
  amount: number; // INR
  issueDate: string; // ISO yyyy-mm-dd
  dueDate: string; // ISO yyyy-mm-dd
  status: InvoiceStatus;
  paidDate?: string; // ISO — when a paid invoice actually landed
}

export interface Expense {
  id: string;
  label: string;
  category: string;
  amount: number;
  date: string;
  essential: boolean;
}

export interface BusinessData {
  businessName: string;
  currency: string;
  openingBalance: number;
  asOf: string;
  safetyBuffer: number;
  paymentDelayDays: number;
  paymentDelaySpreadDays: number;
  horizonDays: number;
  invoices: Invoice[];
  expenses: Expense[];
}

export interface ForecastOptions {
  chaseRecommended?: boolean;
  deferNonEssential?: boolean;
}

// ---- Forecast result (returned by POST /api/forecast) ----

export interface ForecastPoint {
  date: string;
  balance: number;
  balanceBest: number;
  balanceWorst: number;
  band: [number, number];
  inflow: number;
  outflow: number;
}

export interface RankedInvoice extends Invoice {
  expectedDate: string;
  daysLate: number;
  learnedDelay: number | null;
  collectProb: number; // P(this invoice is eventually collected), 0–1
  recommended: boolean;
  avertsShortfall: boolean;
}

export interface LearnedDelay {
  customer: string;
  avgDelayDays: number;
  stdDays: number; // learned uncertainty in the payment delay
  samples: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  openingBalance: number;
  safetyBuffer: number;
  horizonDays: number;
  paymentDelayDays: number;
  asOf: string;
  minBalance: number;
  minBalanceDate: string;
  endingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  shortfall: { date: string; amount: number } | null;
  outstandingTotal: number;
  overdueTotal: number;
  atRiskAmount: number; // Σ amount × P(not collected)
  collectionRate: number; // 0–1, expected share of receivables collected
  dso: number;
  rankedInvoices: RankedInvoice[];
  recommendedChase: {
    invoiceIds: string[];
    broughtForward: number;
    avertsShortfall: boolean;
  };
  learnedDelays: LearnedDelay[];
  options: ForecastOptions;
}
