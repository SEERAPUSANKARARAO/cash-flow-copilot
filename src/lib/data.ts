import type { BusinessData } from "./types";

// Seeded demo dataset for "Rangoli Interiors Pvt Ltd", a small design-and-build
// studio. Paid invoices carry a `paidDate` so the engine can LEARN each
// customer's real payment delay from history. Numbers are tuned so the forecast
// reveals a clear cash crunch in mid-August that chasing one receivable averts.
// `asOf` is fixed so the story is identical every run.
export const seedData: BusinessData = {
  businessName: "Rangoli Interiors Pvt Ltd",
  currency: "INR",
  openingBalance: 380000,
  asOf: "2026-07-20",
  safetyBuffer: 100000,
  paymentDelayDays: 12, // fallback for customers with no history (e.g. Marigold)
  paymentDelaySpreadDays: 8, // ± band for best/worst case
  horizonDays: 60,
  invoices: [
    // --- Paid history (feeds per-customer payment-delay learning) ---
    // Acme Retail — learns ~12 days late
    { id: "INV-0990", customer: "Acme Retail", email: "accounts@acmeretail.in", amount: 140000, issueDate: "2026-04-01", dueDate: "2026-05-01", status: "paid", paidDate: "2026-05-14" },
    { id: "INV-1001", customer: "Acme Retail", email: "accounts@acmeretail.in", amount: 150000, issueDate: "2026-05-02", dueDate: "2026-06-01", status: "paid", paidDate: "2026-06-12" },
    // Vertex Offices — learns ~12 days late
    { id: "INV-0992", customer: "Vertex Offices", email: "ap@vertexoffices.com", amount: 200000, issueDate: "2026-04-10", dueDate: "2026-05-10", status: "paid", paidDate: "2026-05-23" },
    { id: "INV-1005", customer: "Vertex Offices", email: "ap@vertexoffices.com", amount: 220000, issueDate: "2026-05-18", dueDate: "2026-06-17", status: "paid", paidDate: "2026-06-28" },
    // BluePeak Hotels — learns ~10 days late (reliable payer)
    { id: "INV-0994", customer: "BluePeak Hotels", email: "finance@bluepeak.co.in", amount: 110000, issueDate: "2026-04-20", dueDate: "2026-05-20", status: "paid", paidDate: "2026-05-29" },
    { id: "INV-1009", customer: "BluePeak Hotels", email: "finance@bluepeak.co.in", amount: 130000, issueDate: "2026-06-01", dueDate: "2026-07-01", status: "paid", paidDate: "2026-07-12" },
    // Ncore Systems — learns ~12 days late
    { id: "INV-0996", customer: "Ncore Systems", email: "billing@ncore.io", amount: 100000, issueDate: "2026-04-25", dueDate: "2026-05-25", status: "paid", paidDate: "2026-06-06" },
    // Trellis Cafe — learns ~14 days late (chronic slow payer)
    { id: "INV-0998", customer: "Trellis Cafe", email: "owner@trelliscafe.in", amount: 70000, issueDate: "2026-05-06", dueDate: "2026-06-05", status: "paid", paidDate: "2026-06-18" },
    { id: "INV-1000", customer: "Trellis Cafe", email: "owner@trelliscafe.in", amount: 80000, issueDate: "2026-05-21", dueDate: "2026-06-20", status: "paid", paidDate: "2026-07-05" },

    // --- Overdue (due date already passed as of 20 Jul) ---
    { id: "INV-1012", customer: "Acme Retail", email: "accounts@acmeretail.in", amount: 180000, issueDate: "2026-06-05", dueDate: "2026-07-05", status: "overdue" },
    { id: "INV-1018", customer: "Ncore Systems", email: "billing@ncore.io", amount: 120000, issueDate: "2026-06-12", dueDate: "2026-07-12", status: "overdue" },

    // --- Outstanding (due soon / later) ---
    { id: "INV-1021", customer: "BluePeak Hotels", email: "finance@bluepeak.co.in", amount: 240000, issueDate: "2026-06-25", dueDate: "2026-07-25", status: "outstanding" },
    { id: "INV-1025", customer: "Trellis Cafe", email: "owner@trelliscafe.in", amount: 95000, issueDate: "2026-07-03", dueDate: "2026-08-02", status: "outstanding" },
    { id: "INV-1030", customer: "Vertex Offices", email: "ap@vertexoffices.com", amount: 310000, issueDate: "2026-07-13", dueDate: "2026-08-12", status: "outstanding" },
    { id: "INV-1031", customer: "Marigold Studio", email: "hello@marigold.design", amount: 60000, issueDate: "2026-07-19", dueDate: "2026-08-18", status: "outstanding" },
  ],
  expenses: [
    { id: "EXP-201", label: "Supplier — plywood & laminates", category: "Materials", amount: 150000, date: "2026-07-22", essential: true },
    { id: "EXP-202", label: "Payroll (8 staff)", category: "Payroll", amount: 380000, date: "2026-08-01", essential: true },
    { id: "EXP-203", label: "Studio rent", category: "Rent", amount: 110000, date: "2026-08-03", essential: true },
    { id: "EXP-204", label: "Ad campaign — new launch", category: "Marketing", amount: 80000, date: "2026-08-08", essential: false },
    { id: "EXP-205", label: "Supplier — restock hardware", category: "Materials", amount: 220000, date: "2026-08-12", essential: false },
    { id: "EXP-206", label: "GST payment", category: "Tax", amount: 95000, date: "2026-08-20", essential: true },
    { id: "EXP-207", label: "Equipment loan EMI", category: "Debt", amount: 140000, date: "2026-08-28", essential: true },
  ],
};
