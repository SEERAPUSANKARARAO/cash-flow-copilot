# /// script
# requires-python = ">=3.10"
# dependencies = ["reportlab>=4.0", "pillow>=10.0"]
# ///
"""Generate a corner-covering set of *dummy* invoices for testing extraction.

Run:  uv run examples/generate_invoices.py

Writes PDF + PNG invoices to examples/invoices/ and an EXPECTED.json manifest
(the ground-truth extraction for each). All data is fictional — safe to commit.
Covers: ISO / dd-mm-yyyy / long-form / relative (Net-30) dates; Indian, ₹, INR,
USD, decimal, crore, and "/-" amounts; GST/subtotal/total; missing email / due
date; alternate labels (Client / Balance Due); cluttered layouts; and OCR-style
noisy text (tested via the text endpoint).
"""

import json
import os

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "invoices")
os.makedirs(OUT, exist_ok=True)


# ------------------------------------------------------------------ specs
# Each spec fully controls the rendered content; `expect` is the ground truth.
SPECS = [
    {
        "key": "skyline", "type": "pdf", "vendor": "Skyline Interiors", "num": "INV-4501",
        "issue": "Issue Date: 2026-07-15", "due": "Due Date: 2026-08-16",
        "billto_label": "Bill To:", "billto": "Ravi Enterprises", "email": "accounts@ravient.in",
        "items": [("Modular furniture", "Rs. 1,20,000"), ("Installation", "Rs. 65,000")],
        "totals": [("Total Amount Due", "Rs. 1,85,000")], "extras": [],
        "expect": {"customer": "Ravi Enterprises", "amount": 185000, "dueDate": "2026-08-16"},
    },
    {
        "key": "greenfoods", "type": "pdf", "vendor": "Green Foods Pvt Ltd", "num": "GF-2207",
        "issue": "Issue Date: 06/07/2026", "due": "Due Date: 05/08/2026",
        "billto_label": "Bill To:", "billto": "Cafe Mocha", "email": "owner@cafemocha.in",
        "items": [("Bulk grocery supply", "Rs. 92,500")],
        "totals": [("Total Amount Due", "Rs. 92,500")], "extras": [],
        "expect": {"customer": "Cafe Mocha", "amount": 92500, "dueDate": "2026-08-05"},
    },
    {
        "key": "gst-tech", "type": "pdf", "vendor": "TechNova Solutions", "num": "TN-3320",
        "issue": "Issue Date: 2026-07-16", "due": "Due Date: 20 Aug 2026",
        "billto_label": "Bill To:", "billto": "Orbit Media Pvt Ltd", "email": "ap@orbitmedia.in",
        "items": [("Website development", "₹ 2,00,000")],
        "totals": [("Subtotal", "₹ 2,00,000"), ("GST 18%", "₹ 36,000"), ("Total Amount Due", "₹ 2,36,000")],
        "extras": ["GSTIN: 29ABCDE1234F1Z5", "HSN/SAC: 998314"],
        "expect": {"customer": "Orbit Media Pvt Ltd", "amount": 236000, "dueDate": "2026-08-20"},
    },
    {
        "key": "net30-terms", "type": "pdf", "vendor": "Pixel Studio", "num": "PS-0099",
        "issue": "Invoice Date: 2026-07-15", "due": "Payment Terms: Net 30",
        "billto_label": "Bill To:", "billto": "Lotus Realty", "email": "finance@lotusrealty.in",
        "items": [("Brand identity package", "Rs. 1,50,000")],
        "totals": [("Total Due", "Rs. 1,50,000")], "extras": [],
        "expect": {"customer": "Lotus Realty", "amount": 150000, "dueDate": "2026-08-14"},
    },
    {
        "key": "usd-consult", "type": "pdf", "vendor": "Meridian Consulting", "num": "MC-7781",
        "issue": "Issue Date: 2026-07-12", "due": "Due Date: 2026-08-10",
        "billto_label": "Bill To:", "billto": "Nimbus Tech Inc", "email": "ap@nimbustech.com",
        "items": [("Advisory retainer (July)", "$5,000.00")],
        "totals": [("Total Amount Due", "$5,000.00")], "extras": [],
        "expect": {"customer": "Nimbus Tech Inc", "amount": 5000, "dueDate": "2026-08-10"},
    },
    {
        "key": "slash-suffix", "type": "pdf", "vendor": "Anand Hardware", "num": "AH-1155",
        "issue": "Date: 23-07-2026", "due": "Due: 12-08-2026",
        "billto_label": "Bill To:", "billto": "BuildRight Constructions", "email": "ap@buildright.co.in",
        "items": [("Cement & fittings", "Rs. 78,500/-")],
        "totals": [("Amount Payable", "Rs. 78,500/-")], "extras": [],
        "expect": {"customer": "BuildRight Constructions", "amount": 78500, "dueDate": "2026-08-12"},
    },
    {
        "key": "no-email", "type": "pdf", "vendor": "Sunrise Textiles", "num": "ST-4410",
        "issue": "Issue Date: 2026-07-19", "due": "Due Date: 2026-08-18",
        "billto_label": "Bill To:", "billto": "Fabindia Corner", "email": None,
        "items": [("Cotton bolts (200m)", "Rs. 64,000")],
        "totals": [("Total Amount Due", "Rs. 64,000")], "extras": [],
        "expect": {"customer": "Fabindia Corner", "amount": 64000, "dueDate": "2026-08-18"},
    },
    {
        "key": "crore", "type": "pdf", "vendor": "Vector Infra Ltd", "num": "VI-9002",
        "issue": "Issue Date: 2026-07-10", "due": "Due Date: 2026-09-01",
        "billto_label": "Bill To:", "billto": "Highline Developers", "email": "accounts@highline.in",
        "items": [("Structural steel — Phase 1", "Rs. 1,20,00,000")],
        "totals": [("Total Amount Due", "Rs. 1,20,00,000")], "extras": [],
        "expect": {"customer": "Highline Developers", "amount": 12000000, "dueDate": "2026-09-01"},
    },
    {
        "key": "decimal", "type": "pdf", "vendor": "QuickShip Logistics", "num": "QS-5521",
        "issue": "Issue Date: 2026-07-17", "due": "Due Date: 2026-08-08",
        "billto_label": "Bill To:", "billto": "Delta Retail", "email": "pay@deltaretail.in",
        "items": [("Freight — 3 consignments", "Rs. 45,750.50")],
        "totals": [("Total Amount Due", "Rs. 45,750.50")], "extras": [],
        "expect": {"customer": "Delta Retail", "amount": 45750.5, "dueDate": "2026-08-08"},
    },
    {
        "key": "cluttered-client", "type": "pdf", "vendor": "Prime Electricals", "num": "PE-6640",
        "issue": "Invoice Date: 2026-07-21", "due": "Due Date: 2026-08-25",
        "billto_label": "Client:", "billto": "Grandeur Hotels", "email": "ap@grandeurhotels.in",
        "items": [("Wiring & fixtures", "Rs. 82,000"), ("Labour", "Rs. 9,200")],
        "totals": [("Balance Due", "Rs. 91,200")],
        "extras": ["GSTIN: 27PRIME5678K1Z9", "Address: 14 MG Road, Pune 411001", "Amount in words: Ninety One Thousand Two Hundred Only"],
        "expect": {"customer": "Grandeur Hotels", "amount": 91200, "dueDate": "2026-08-25"},
    },
    {
        "key": "no-due", "type": "pdf", "vendor": "Bloom Florists", "num": "BF-1201",
        "issue": "Issue Date: 2026-07-20", "due": None,
        "billto_label": "Bill To:", "billto": "The Wedding Co", "email": "events@weddingco.in",
        "items": [("Event floral decor", "Rs. 55,000")],
        "totals": [("Total Amount Due", "Rs. 55,000")], "extras": [],
        "expect": {"customer": "The Wedding Co", "amount": 55000, "dueDate": None},
    },
    # ---- Photos (PNG): tested manually via the in-browser OCR path ----
    {
        "key": "metroprint", "type": "png", "vendor": "Metro Print Works", "num": "MP-8890",
        "issue": "Issue: 18 July 2026", "due": "Due Date: 12 August 2026",
        "billto_label": "Bill To:", "billto": "Bright Ads Agency", "email": "pay@brightads.in",
        "items": [("Brochure printing (5000)", "Rs. 48,000"), ("Design", "Rs. 16,000")],
        "totals": [("Total Amount Due", "Rs. 64,000")], "extras": [],
        "expect": {"customer": "Bright Ads Agency", "amount": 64000, "dueDate": "2026-08-12"},
    },
    {
        "key": "kwality-photo", "type": "png", "vendor": "Kwality Sweets", "num": "KS-3031",
        "issue": "Issue: 24 July 2026", "due": "Due Date: 09 Aug 2026",
        "billto_label": "Bill To:", "billto": "Sharma Traders", "email": "accounts@sharmatraders.in",
        "items": [("Festive hampers (100)", "Rs. 47,500")],
        "totals": [("Total Amount Due", "Rs. 47,500")], "extras": [],
        "expect": {"customer": "Sharma Traders", "amount": 47500, "dueDate": "2026-08-09"},
    },
    # ---- OCR-style noisy / informal text: tested via the /api/extract-text endpoint ----
    {
        "key": "ocr-noisy", "type": "text",
        "text": "lNVOlCE #INV-9  Bi1l To: Kwality Foods  Amt Due: Rs 47,500  Due: 09 Aug 2026  emai1 ap@kwalityfoods.in",
        "expect": {"customer": "Kwality Foods", "amount": 47500, "dueDate": "2026-08-09"},
    },
    {
        "key": "whatsapp-informal", "type": "text",
        "text": "hi pls clear the pending bill for Ravi Stores - amount 22000, due by 15th aug 2026. thanks",
        "expect": {"customer": "Ravi Stores", "amount": 22000, "dueDate": "2026-08-15"},
    },
]


# ------------------------------------------------------------------ rendering
def _draw_pdf(spec):
    path = os.path.join(OUT, f"invoice-{spec['key']}.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    c.setFont("Helvetica-Bold", 22)
    c.drawString(25 * mm, h - 30 * mm, spec["vendor"])
    c.setFont("Helvetica", 11)
    c.drawString(25 * mm, h - 37 * mm, "TAX INVOICE")
    c.drawRightString(w - 25 * mm, h - 30 * mm, f"Invoice: {spec['num']}")
    c.drawRightString(w - 25 * mm, h - 36 * mm, spec["issue"])
    if spec["due"]:
        c.drawRightString(w - 25 * mm, h - 42 * mm, spec["due"])
    c.setFont("Helvetica-Bold", 11)
    c.drawString(25 * mm, h - 55 * mm, spec["billto_label"])
    c.setFont("Helvetica", 11)
    c.drawString(25 * mm, h - 61 * mm, spec["billto"])
    if spec["email"]:
        c.drawString(25 * mm, h - 67 * mm, f"Email: {spec['email']}")
    y = h - 85 * mm
    c.setFont("Helvetica-Bold", 11)
    c.drawString(25 * mm, y, "Description")
    c.drawRightString(w - 25 * mm, y, "Amount")
    c.line(25 * mm, y - 2 * mm, w - 25 * mm, y - 2 * mm)
    c.setFont("Helvetica", 11)
    for desc, amt in spec["items"]:
        y -= 8 * mm
        c.drawString(25 * mm, y, desc)
        c.drawRightString(w - 25 * mm, y, amt)
    y -= 6 * mm
    for label, amt in spec["totals"]:
        y -= 8 * mm
        bold = label == spec["totals"][-1][0]
        c.setFont("Helvetica-Bold" if bold else "Helvetica", 13 if bold else 11)
        c.drawString(25 * mm, y, label)
        c.drawRightString(w - 25 * mm, y, amt)
    c.setFont("Helvetica", 9)
    for ex in spec["extras"]:
        y -= 7 * mm
        c.drawString(25 * mm, y, ex)
    c.save()
    return os.path.basename(path)


def _font(sz, bold=False):
    p = f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf"
    try:
        return ImageFont.truetype(p, sz)
    except Exception:
        return ImageFont.load_default()


def _draw_png(spec):
    path = os.path.join(OUT, f"invoice-{spec['key']}.png")
    img = Image.new("RGB", (900, 720), "white")
    d = ImageDraw.Draw(img)
    d.text((40, 30), spec["vendor"], fill="black", font=_font(34, True))
    d.text((40, 82), "INVOICE", fill="black", font=_font(20))
    d.text((560, 35), f"Invoice: {spec['num']}", fill="black", font=_font(20))
    d.text((560, 65), spec["issue"], fill="black", font=_font(20))
    if spec["due"]:
        d.text((560, 95), spec["due"], fill="black", font=_font(20))
    d.text((40, 160), spec["billto_label"], fill="black", font=_font(22, True))
    d.text((40, 196), spec["billto"], fill="black", font=_font(22))
    if spec["email"]:
        d.text((40, 228), "Email: " + spec["email"], fill="black", font=_font(20))
    y = 300
    d.text((40, y), "Description", fill="black", font=_font(20, True))
    d.text((640, y), "Amount", fill="black", font=_font(20, True))
    d.line((40, y + 30, 860, y + 30), fill="black")
    for desc, amt in spec["items"]:
        y += 45
        d.text((40, y), desc, fill="black", font=_font(20))
        d.text((640, y), amt, fill="black", font=_font(20))
    y += 30
    for label, amt in spec["totals"]:
        y += 42
        bold = label == spec["totals"][-1][0]
        d.text((40, y), label, fill="black", font=_font(24 if bold else 20, bold))
        d.text((560, y), amt, fill="black", font=_font(24 if bold else 20, bold))
    img.save(path)
    return os.path.basename(path)


# ------------------------------------------------------------------ build
manifest = []
counts = {"pdf": 0, "png": 0, "text": 0}
for spec in SPECS:
    entry = {"key": spec["key"], "type": spec["type"], "expect": spec["expect"]}
    if spec["type"] == "pdf":
        entry["file"] = _draw_pdf(spec)
    elif spec["type"] == "png":
        entry["file"] = _draw_png(spec)
    else:
        entry["text"] = spec["text"]
    counts[spec["type"]] += 1
    manifest.append(entry)

with open(os.path.join(OUT, "EXPECTED.json"), "w") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)

print(f"Wrote {len(manifest)} fixtures to {OUT}")
print(f"  PDFs: {counts['pdf']}  PNGs: {counts['png']}  text: {counts['text']}")
print("  Manifest: EXPECTED.json")
