// Domain model for the SMB Cash-Flow Copilot.

export type InvoiceStatus = "paid" | "outstanding" | "overdue";

export interface Invoice {
  id: string;
  customer: string;
  email: string;
  amount: number; // INR
  issueDate: string; // ISO yyyy-mm-dd
  dueDate: string; // ISO yyyy-mm-dd
  status: InvoiceStatus;
}

export interface Expense {
  id: string;
  label: string;
  category: string;
  amount: number; // INR outflow (positive)
  date: string; // ISO yyyy-mm-dd it hits the account
  essential: boolean; // false => can be deferred
}

export interface BusinessData {
  businessName: string;
  currency: string; // "INR"
  openingBalance: number;
  asOf: string; // ISO date treated as "today" (anchored for a deterministic demo)
  safetyBuffer: number; // minimum cash we want to keep on hand
  paymentDelayDays: number; // assumed days customers pay AFTER the due date
  horizonDays: number; // forecast horizon
  invoices: Invoice[];
  expenses: Expense[];
}
