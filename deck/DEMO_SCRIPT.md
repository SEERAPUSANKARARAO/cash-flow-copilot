# Demo script — Cash-Flow Copilot (HackLabify V1.0)

A tight **2-minute** live walkthrough for the finale, plus the recording plan for the
online-evaluation video. Rehearse it ≥3×. The demo is what's judged — practise the
*story*, not the code.

---

## Before you present (setup checklist)

- [ ] `npm run dev` running; browser at **http://localhost:3000** (full-screen, zoom ~110%).
- [ ] Optional but stronger: `GROQ_API_KEY` in `.env.local` so the advisory + emails
      are live LLM text (Groq · Llama 3.3). Without it the deterministic fallback still
      tells the same story.
- [ ] App on the **seeded "Rangoli Interiors"** data (default). Do **not** upload a CSV until
      the very end.
- [ ] Have the `invoices-sample.csv` (from the "Sample CSV" button) on the desktop for the
      upload moment.
- [ ] **Backup:** a screen-recording of this exact flow saved locally, in case Wi-Fi/API dies.

---

## The 2-minute script (spoken + on-screen)

**[0:00–0:20] The problem — hook.**
> "82% of small businesses that fail cite cash-flow problems. Not profit — *timing*. They're
> owed money, but it arrives after payroll and rent are due. Owners never see it coming.
> This is Cash-Flow Copilot."

*(On screen: the dashboard, KPI row visible.)*

**[0:20–0:45] The crunch — point at the numbers.**
> "This is Rangoli Interiors, a small design studio. They have ₹3.8 lakh in the bank and
> feel fine. But our forecast projects the next 60 days —"

*(Point to the chart's red dip and the KPI card.)*

> "— and on the 12th of August their cash goes **negative**, ₹1.2 lakh below their safety
> buffer. Payroll bounces. They had no idea."

**[0:45–1:15] The AI acts — the differentiator.**
> "Most tools stop at the chart. Ours acts."

*(Point to the AI advisory panel.)*

> "The Copilot says exactly what to do this week: chase invoice INV-1030 from Vertex —
> ₹3.1 lakh — because pulling that one payment forward covers the entire gap."

*(Scroll to the invoices table; point to the ◆ recommended row. Click **Draft reminder**.)*

> "And it doesn't just tell you — it drafts the email."

*(Modal opens with the drafted reminder. Click the **Firm** tone chip to show escalation.)*

> "Friendly, firm, or final — the owner picks a tone, reviews, and sends in one click."

*(Click **Approve & send** → row shows "Sent".)*

**[1:15–1:40] Trust + your own data.**
> "The forecast is a deterministic engine — the math always runs. An open-source Llama
> model on Groq adds the explanation and the emails on top. And it's not a toy —"

*(Scroll down, click **Upload CSV**, pick `invoices-sample.csv`.)*

> "— upload your own invoices and the whole forecast re-runs on your real numbers, live."

*(The KPIs/chart update.)*

**[1:40–2:00] Close.**
> "So in one screen, a shop owner goes from 'I think we're fine' to a dated warning and a
> one-click fix that keeps the lights on. Built and working today, in two days. That's
> Cash-Flow Copilot — it doesn't just chart the crunch, it prevents it. Thank you."

---

## Online-evaluation video plan (record this)

Same flow, 2–3 min, screen-recorded with voiceover. Structure:
1. **10s** title card (slide 1 of the deck).
2. **~2 min** the walkthrough above.
3. **10s** end card: "Working prototype · Next.js + Groq (Llama 3.3) · [repo/URL]".

Tips: hide bookmarks/notifications, record at 1080p, keep the cursor deliberate, and cut any
dead air while the AI text streams (or pre-warm it before recording).

---

## If something breaks (recover fast)

- **AI text is slow/blank:** it's fine — say "running on our deterministic fallback" and keep
  going; the numbers and emails still appear.
- **Wi-Fi/API dead:** switch to the backup recording without apology; narrate over it.
- **CSV upload misbehaves:** skip it — it's the last beat, not the core story. Click
  "Reset to demo" and close on the seeded numbers.
