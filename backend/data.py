"""Seeded demo dataset — the single source of truth for the demo business.

Paid invoices carry `paidDate` so the forecast engine can LEARN each customer's
real payment delay. Tuned so the forecast reveals a mid-August cash crunch that
chasing one receivable averts. `asOf` is fixed so the story is identical every run.
"""

from models import BusinessData

seed_data = BusinessData(
    businessName="Rangoli Interiors Pvt Ltd",
    currency="INR",
    openingBalance=380000,
    asOf="2026-07-20",
    safetyBuffer=100000,
    paymentDelayDays=12,
    paymentDelaySpreadDays=8,
    horizonDays=60,
    invoices=[
        # --- Paid history (feeds per-customer payment-delay learning) ---
        {"id": "INV-0990", "customer": "Acme Retail", "email": "accounts@acmeretail.in", "amount": 140000, "issueDate": "2026-04-01", "dueDate": "2026-05-01", "status": "paid", "paidDate": "2026-05-14"},
        {"id": "INV-1001", "customer": "Acme Retail", "email": "accounts@acmeretail.in", "amount": 150000, "issueDate": "2026-05-02", "dueDate": "2026-06-01", "status": "paid", "paidDate": "2026-06-12"},
        {"id": "INV-0992", "customer": "Vertex Offices", "email": "ap@vertexoffices.com", "amount": 200000, "issueDate": "2026-04-10", "dueDate": "2026-05-10", "status": "paid", "paidDate": "2026-05-23"},
        {"id": "INV-1005", "customer": "Vertex Offices", "email": "ap@vertexoffices.com", "amount": 220000, "issueDate": "2026-05-18", "dueDate": "2026-06-17", "status": "paid", "paidDate": "2026-06-28"},
        {"id": "INV-0994", "customer": "BluePeak Hotels", "email": "finance@bluepeak.co.in", "amount": 110000, "issueDate": "2026-04-20", "dueDate": "2026-05-20", "status": "paid", "paidDate": "2026-05-29"},
        {"id": "INV-1009", "customer": "BluePeak Hotels", "email": "finance@bluepeak.co.in", "amount": 130000, "issueDate": "2026-06-01", "dueDate": "2026-07-01", "status": "paid", "paidDate": "2026-07-12"},
        {"id": "INV-0996", "customer": "Ncore Systems", "email": "billing@ncore.io", "amount": 100000, "issueDate": "2026-04-25", "dueDate": "2026-05-25", "status": "paid", "paidDate": "2026-06-06"},
        {"id": "INV-0998", "customer": "Trellis Cafe", "email": "owner@trelliscafe.in", "amount": 70000, "issueDate": "2026-05-06", "dueDate": "2026-06-05", "status": "paid", "paidDate": "2026-06-18"},
        {"id": "INV-1000", "customer": "Trellis Cafe", "email": "owner@trelliscafe.in", "amount": 80000, "issueDate": "2026-05-21", "dueDate": "2026-06-20", "status": "paid", "paidDate": "2026-07-05"},
        # --- Overdue ---
        {"id": "INV-1012", "customer": "Acme Retail", "email": "accounts@acmeretail.in", "amount": 180000, "issueDate": "2026-06-05", "dueDate": "2026-07-05", "status": "overdue"},
        {"id": "INV-1018", "customer": "Ncore Systems", "email": "billing@ncore.io", "amount": 120000, "issueDate": "2026-06-12", "dueDate": "2026-07-12", "status": "overdue"},
        # --- Outstanding ---
        {"id": "INV-1021", "customer": "BluePeak Hotels", "email": "finance@bluepeak.co.in", "amount": 240000, "issueDate": "2026-06-25", "dueDate": "2026-07-25", "status": "outstanding"},
        {"id": "INV-1025", "customer": "Trellis Cafe", "email": "owner@trelliscafe.in", "amount": 95000, "issueDate": "2026-07-03", "dueDate": "2026-08-02", "status": "outstanding"},
        {"id": "INV-1030", "customer": "Vertex Offices", "email": "ap@vertexoffices.com", "amount": 310000, "issueDate": "2026-07-13", "dueDate": "2026-08-12", "status": "outstanding"},
        {"id": "INV-1031", "customer": "Marigold Studio", "email": "hello@marigold.design", "amount": 60000, "issueDate": "2026-07-19", "dueDate": "2026-08-18", "status": "outstanding"},
    ],
    expenses=[
        {"id": "EXP-201", "label": "Supplier — plywood & laminates", "category": "Materials", "amount": 150000, "date": "2026-07-22", "essential": True},
        {"id": "EXP-202", "label": "Payroll (8 staff)", "category": "Payroll", "amount": 380000, "date": "2026-08-01", "essential": True},
        {"id": "EXP-203", "label": "Studio rent", "category": "Rent", "amount": 110000, "date": "2026-08-03", "essential": True},
        {"id": "EXP-204", "label": "Ad campaign — new launch", "category": "Marketing", "amount": 80000, "date": "2026-08-08", "essential": False},
        {"id": "EXP-205", "label": "Supplier — restock hardware", "category": "Materials", "amount": 220000, "date": "2026-08-12", "essential": False},
        {"id": "EXP-206", "label": "GST payment", "category": "Tax", "amount": 95000, "date": "2026-08-20", "essential": True},
        {"id": "EXP-207", "label": "Equipment loan EMI", "category": "Debt", "amount": 140000, "date": "2026-08-28", "essential": True},
    ],
)
