import type { ForecastResult } from "@/lib/forecast";
import { inr, longDate } from "@/lib/format";

function StatCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "danger" | "positive";
}) {
  const valueColor =
    tone === "danger"
      ? "text-[var(--danger)]"
      : tone === "positive"
        ? "text-[var(--positive)]"
        : "text-[var(--text)]";
  return (
    <div className="card p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
        {label}
      </div>
      <div className={`mt-2 text-2xl font-semibold tabular-nums ${valueColor}`}>
        {value}
      </div>
      {sub && (
        <div className="mt-1 text-xs text-[var(--text-muted)]">{sub}</div>
      )}
    </div>
  );
}

export default function KpiCards({ f }: { f: ForecastResult }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard
        label="Cash today"
        value={inr(f.openingBalance)}
        sub={`as of ${longDate(f.asOf)}`}
      />
      <StatCard
        label="Projected low point"
        value={inr(f.minBalance)}
        sub={longDate(f.minBalanceDate)}
        tone={f.shortfall ? "danger" : "positive"}
      />
      <StatCard
        label={f.shortfall ? "Cash shortfall" : "Buffer headroom"}
        value={
          f.shortfall
            ? inr(f.shortfall.amount)
            : inr(f.minBalance - f.safetyBuffer)
        }
        sub={
          f.shortfall
            ? `below ${inr(f.safetyBuffer)} buffer on ${longDate(f.shortfall.date)}`
            : `above ${inr(f.safetyBuffer)} safety buffer`
        }
        tone={f.shortfall ? "danger" : "positive"}
      />
      <StatCard
        label="Receivables · DSO"
        value={inr(f.overdueTotal + f.outstandingTotal)}
        sub={`${inr(f.overdueTotal)} overdue · DSO ≈ ${f.dso}d`}
      />
    </div>
  );
}
