# /// script
# requires-python = ">=3.10"
# dependencies = ["reportlab>=4.0", "pillow>=10.0"]
# ///
"""Generate realistic *dummy* invoices for testing the scan feature.

Run:  uv run examples/generate_invoices.py
Writes PDF + PNG invoices (varied layouts + date formats) to examples/invoices/.
All data is fictional — safe to commit and share.
"""

import os

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "invoices")
os.makedirs(OUT, exist_ok=True)


def pdf_invoice(path, vendor, num, bill_to, email, items, issue, due):
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    c.setFont("Helvetica-Bold", 22)
    c.drawString(25 * mm, h - 30 * mm, vendor)
    c.setFont("Helvetica", 11)
    c.drawString(25 * mm, h - 37 * mm, "TAX INVOICE")
    c.drawRightString(w - 25 * mm, h - 30 * mm, f"Invoice: {num}")
    c.drawRightString(w - 25 * mm, h - 36 * mm, f"Issue Date: {issue}")
    c.drawRightString(w - 25 * mm, h - 42 * mm, f"Due Date: {due}")
    c.setFont("Helvetica-Bold", 11)
    c.drawString(25 * mm, h - 55 * mm, "Bill To:")
    c.setFont("Helvetica", 11)
    c.drawString(25 * mm, h - 61 * mm, bill_to)
    c.drawString(25 * mm, h - 67 * mm, f"Email: {email}")
    y = h - 85 * mm
    c.setFont("Helvetica-Bold", 11)
    c.drawString(25 * mm, y, "Description")
    c.drawRightString(w - 25 * mm, y, "Amount")
    c.line(25 * mm, y - 2 * mm, w - 25 * mm, y - 2 * mm)
    c.setFont("Helvetica", 11)
    total = 0
    for desc, amt in items:
        y -= 8 * mm
        c.drawString(25 * mm, y, desc)
        c.drawRightString(w - 25 * mm, y, f"Rs. {amt:,}")
        total += amt
    y -= 12 * mm
    c.setFont("Helvetica-Bold", 13)
    c.drawString(25 * mm, y, "Total Amount Due")
    c.drawRightString(w - 25 * mm, y, f"Rs. {total:,}")
    c.save()


def _font(sz, bold=False):
    p = f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf"
    try:
        return ImageFont.truetype(p, sz)
    except Exception:
        return ImageFont.load_default()


def png_invoice(path, vendor, num, bill_to, email, items, issue, due):
    img = Image.new("RGB", (900, 700), "white")
    d = ImageDraw.Draw(img)
    d.text((40, 30), vendor, fill="black", font=_font(34, True))
    d.text((40, 82), "INVOICE", fill="black", font=_font(20))
    d.text((560, 35), f"Invoice: {num}", fill="black", font=_font(20))
    d.text((560, 65), f"Issue: {issue}", fill="black", font=_font(20))
    d.text((560, 95), f"Due Date: {due}", fill="black", font=_font(20))
    d.text((40, 160), "Bill To:", fill="black", font=_font(22, True))
    d.text((40, 196), bill_to, fill="black", font=_font(22))
    d.text((40, 228), "Email: " + email, fill="black", font=_font(20))
    y = 300
    d.text((40, y), "Description", fill="black", font=_font(20, True))
    d.text((640, y), "Amount", fill="black", font=_font(20, True))
    d.line((40, y + 30, 860, y + 30), fill="black")
    total = 0
    for desc, amt in items:
        y += 45
        d.text((40, y), desc, fill="black", font=_font(20))
        d.text((640, y), f"Rs. {amt:,}", fill="black", font=_font(20))
        total += amt
    y += 70
    d.text((40, y), "Total Amount Due", fill="black", font=_font(24, True))
    d.text((560, y), f"Rs. {total:,}", fill="black", font=_font(24, True))
    img.save(path)


pdf_invoice(f"{OUT}/invoice-skyline.pdf", "Skyline Interiors", "INV-4501",
            "Ravi Enterprises", "accounts@ravient.in",
            [("Modular furniture", 120000), ("Installation", 65000)],
            "2026-07-15", "2026-08-16")

pdf_invoice(f"{OUT}/invoice-greenfoods.pdf", "Green Foods Pvt Ltd", "GF-2207",
            "Cafe Mocha", "owner@cafemocha.in",
            [("Bulk grocery supply", 92500)], "06/07/2026", "05/08/2026")

png_invoice(f"{OUT}/invoice-metroprint.png", "Metro Print Works", "MP-8890",
            "Bright Ads Agency", "pay@brightads.in",
            [("Brochure printing (5000)", 48000), ("Design", 16000)],
            "18 July 2026", "12 August 2026")

png_invoice(f"{OUT}/invoice-anand.png", "Anand Hardware", "AH-1155",
            "BuildRight Constructions", "ap@buildright.co.in",
            [("Cement & fittings", 120000)], "2026-07-23", "2026-08-22")

print("Wrote 4 sample invoices to", OUT)
