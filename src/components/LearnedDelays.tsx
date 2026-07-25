import { Brain } from "lucide-react";
import type { ForecastResult } from "@/lib/forecast";

export default function LearnedDelays({ f }: { f: ForecastResult }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <Brain size={16} className="text-[var(--accent)]" />
        <h2 className="text-sm font-semibold">Learned payment behaviour</h2>
      </div>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
        Average days each customer actually pays after the due date — learned from their
        paid-invoice history, and used to time the forecast.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {f.learnedDelays.map((d) => {
          const slow = d.avgDelayDays >= 14;
          return (
            <span
              key={d.customer}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                slow
                  ? "border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
              }`}
            >
              <span className="font-medium">{d.customer}</span>
              <span className="tabular-nums">
                ~{d.avgDelayDays}d late
              </span>
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-[var(--text-muted)]">
        New customers with no history use the {f.paymentDelayDays}-day default.
      </p>
    </div>
  );
}
