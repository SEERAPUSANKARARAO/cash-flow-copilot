import { llmText, hasLlmKey } from "@/lib/llm";
import { inr, longDate } from "@/lib/format";

// POST /api/draft-email — draft a polite, escalating payment-reminder email for
// one invoice. Uses the LLM when a key is set; deterministic template otherwise.

export type Tone = "friendly" | "firm" | "final";

export interface DraftEmailRequest {
  businessName: string;
  invoice: {
    id: string;
    customer: string;
    email: string;
    amount: number;
    dueDate: string;
    daysLate: number;
    status: string;
  };
  tone: Tone;
}

function mockEmail(d: DraftEmailRequest): { subject: string; body: string } {
  const { invoice: inv, businessName, tone } = d;
  const amt = inr(inv.amount);
  const due = longDate(inv.dueDate);

  if (tone === "final") {
    return {
      subject: `Final reminder — invoice ${inv.id} (${amt}) now ${inv.daysLate} days overdue`,
      body:
        `Dear ${inv.customer},\n\n` +
        `Despite our earlier reminders, invoice ${inv.id} for ${amt}, due on ${due}, remains unpaid — now ${inv.daysLate} days overdue.\n\n` +
        `We'd like to resolve this amicably. Please arrange payment within 3 working days, or reply so we can agree a plan. If it helps, we're happy to share payment details again.\n\n` +
        `Thank you for your prompt attention.\n\nRegards,\n${businessName}`,
    };
  }
  if (tone === "firm") {
    return {
      subject: `Reminder — invoice ${inv.id} (${amt}) is overdue`,
      body:
        `Hi ${inv.customer},\n\n` +
        `A quick follow-up: invoice ${inv.id} for ${amt} was due on ${due} and is now ${inv.daysLate} days past due.\n\n` +
        `Could you let us know when we can expect payment? If it's already on its way, please ignore this. Happy to resend the invoice or payment details if useful.\n\n` +
        `Thanks so much,\n${businessName}`,
    };
  }
  return {
    subject: `Gentle reminder — invoice ${inv.id} (${amt})`,
    body:
      `Hi ${inv.customer},\n\n` +
      `Hope you're well! Just a friendly nudge that invoice ${inv.id} for ${amt} (due ${due}) is still showing as unpaid on our side.\n\n` +
      `Would you be able to take a look when you get a moment? Let me know if you need anything from us to process it.\n\n` +
      `Warm regards,\n${businessName}`,
  };
}

function parseSubjectBody(text: string): { subject: string; body: string } {
  const m = text.match(/subject\s*:\s*(.+)/i);
  if (m) {
    const subject = m[1].trim();
    const body = text.slice(text.indexOf(m[0]) + m[0].length).trim();
    return { subject, body: body || text };
  }
  // No explicit "Subject:" — use the first line as the subject.
  const [first, ...rest] = text.split("\n");
  return { subject: first.trim(), body: rest.join("\n").trim() || text };
}

export async function POST(request: Request) {
  const d = (await request.json()) as DraftEmailRequest;

  if (!hasLlmKey()) {
    return Response.json({ ...mockEmail(d), source: "mock" });
  }

  try {
    const toneGuide: Record<Tone, string> = {
      friendly: "warm and light — a first gentle nudge, assume good faith",
      firm: "polite but clearer — a second follow-up that asks for a payment date",
      final: "professional and firm — a final reminder with a clear deadline, still courteous",
    };
    const system =
      "You draft short payment-reminder emails for a small business in India. " +
      "Return the email as 'Subject: <line>' on the first line, then a blank line, then the body. " +
      "Keep it under 130 words, courteous, and specific. Sign off with the business name. " +
      "No markdown, no placeholders like [amount] — use the real values given.";
    const user =
      `From: ${d.businessName}\n` +
      `To customer: ${d.invoice.customer} <${d.invoice.email}>\n` +
      `Invoice ${d.invoice.id} for ${inr(d.invoice.amount)}, due ${longDate(
        d.invoice.dueDate,
      )}, currently ${d.invoice.daysLate} days late (status: ${d.invoice.status}).\n` +
      `Tone: ${toneGuide[d.tone]}.`;

    const text = await llmText(system, user, 500, 0.6);
    return Response.json({ ...parseSubjectBody(text), source: "groq" });
  } catch (err) {
    console.error("draft-email: LLM call failed, using mock:", err);
    return Response.json({ ...mockEmail(d), source: "mock" });
  }
}
