import { llmText, hasLlmKey } from "@/lib/llm";
import { inr, longDate } from "@/lib/format";

// POST /api/advisory — turn a forecast summary into a short, plain-language
// "what to do this week" advisory. Uses the LLM when a key is set; otherwise a
// deterministic template so the demo always works.

export interface AdvisoryRequest {
  businessName: string;
  asOf: string;
  openingBalance: number;
  minBalance: number;
  minBalanceDate: string;
  endingBalance: number;
  safetyBuffer: number;
  shortfall: { date: string; amount: number } | null;
  overdueTotal: number;
  outstandingTotal: number;
  dso: number;
  recommended: {
    id: string;
    customer: string;
    amount: number;
    expectedDate: string;
    daysLate: number;
    avertsShortfall: boolean;
  }[];
  deferrableExpenses: { label: string; amount: number; date: string }[];
  broughtForward: number;
  avertsShortfall: boolean;
}

function mockAdvisory(d: AdvisoryRequest): string {
  const lines: string[] = [];
  if (d.shortfall) {
    lines.push(
      `⚠️ Heads up: at the current pace your cash dips to ${inr(
        d.minBalance,
      )} on ${longDate(d.minBalanceDate)} — that's ${inr(
        d.shortfall.amount,
      )} below your ${inr(d.safetyBuffer)} safety buffer.`,
    );
    const chase = d.recommended.filter((r) => r.avertsShortfall);
    if (chase.length) {
      const names = chase
        .map((c) => `${c.id} (${c.customer}, ${inr(c.amount)})`)
        .join(" and ");
      lines.push(
        `Do this week: chase ${names}. Pulling ${inr(
          d.broughtForward,
        )} forward covers the gap and keeps you above buffer.`,
      );
    }
    if (d.deferrableExpenses.length) {
      const e = d.deferrableExpenses[0];
      lines.push(
        `If a customer stalls, defer "${e.label}" (${inr(
          e.amount,
        )}) as a backup — it's non-essential this cycle.`,
      );
    }
  } else {
    lines.push(
      `✅ You're clear: cash stays above your ${inr(
        d.safetyBuffer,
      )} buffer across the horizon (low point ${inr(
        d.minBalance,
      )} on ${longDate(d.minBalanceDate)}).`,
    );
    if (d.overdueTotal > 0) {
      lines.push(
        `Still worth doing: collect the ${inr(
          d.overdueTotal,
        )} in overdue invoices to rebuild your runway.`,
      );
    }
  }
  lines.push(
    `Receivables: ${inr(d.overdueTotal)} overdue, ${inr(
      d.outstandingTotal,
    )} outstanding · DSO ≈ ${d.dso} days.`,
  );
  return lines.join("\n\n");
}

export async function POST(request: Request) {
  const d = (await request.json()) as AdvisoryRequest;

  if (!hasLlmKey()) {
    return Response.json({ advisory: mockAdvisory(d), source: "mock" });
  }

  try {
    const system =
      "You are a sharp, practical cash-flow advisor for a small business owner in India. " +
      "Write a short weekly advisory (max ~90 words) in plain language — no jargon. " +
      "Lead with the single most important action. Reference specific invoice IDs, customers, " +
      "amounts (in ₹) and dates from the data. Be direct and calm, not alarmist. " +
      "Use at most 3 short paragraphs; no headings, no markdown lists.";
    const user =
      `Business: ${d.businessName}. As of ${d.asOf}.\n` +
      `Opening cash ${inr(d.openingBalance)}, safety buffer ${inr(d.safetyBuffer)}.\n` +
      `Projected low point: ${inr(d.minBalance)} on ${d.minBalanceDate}. ` +
      `Ending: ${inr(d.endingBalance)}.\n` +
      (d.shortfall
        ? `SHORTFALL: ${inr(d.shortfall.amount)} below buffer on ${d.shortfall.date}.\n`
        : `No shortfall — stays above buffer.\n`) +
      `Overdue receivables ${inr(d.overdueTotal)}, outstanding ${inr(
        d.outstandingTotal,
      )}, DSO ~${d.dso} days.\n` +
      `Recommended to chase: ${
        d.recommended
          .map(
            (r) =>
              `${r.id}/${r.customer}/${inr(r.amount)}/expected ${r.expectedDate}/${
                r.daysLate
              }d late${r.avertsShortfall ? "/averts shortfall" : ""}`,
          )
          .join("; ") || "none"
      }.\n` +
      `Chasing them brings ${inr(d.broughtForward)} forward (${
        d.avertsShortfall ? "closes the gap" : "helps but may not fully close it"
      }).\n` +
      `Deferrable expenses: ${
        d.deferrableExpenses
          .map((e) => `${e.label}/${inr(e.amount)}/${e.date}`)
          .join("; ") || "none"
      }.`;

    const advisory = await llmText(system, user, 600);
    return Response.json({ advisory, source: "groq" });
  } catch (err) {
    // Never let an API hiccup break the demo — fall back to the mock.
    console.error("advisory: LLM call failed, using mock:", err);
    return Response.json({ advisory: mockAdvisory(d), source: "mock" });
  }
}
