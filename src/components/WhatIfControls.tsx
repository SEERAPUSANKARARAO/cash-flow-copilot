"use client";

import { Sliders } from "lucide-react";
import type { ForecastResult } from "@/lib/forecast";
import type { ForecastOptions } from "@/lib/types";
import { inr, shortDate } from "@/lib/format";

function Toggle({
  on,
  onClick,
  title,
  desc,
}: {
  on: boolean;
  onClick: () => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-xl border border-[var(--border)] p-3 text-left transition hover:border-[var(--accent)]"
    >
      <span
        className={`mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
          on ? "bg-[var(--accent)]" : "bg-[var(--surface-2)]"
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white transition ${on ? "translate-x-4" : ""}`}
        />
      </span>
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-[var(--text-muted)]">{desc}</span>
      </span>
    </button>
  );
}

export default function WhatIfControls({
  f,
  options,
  onChange,
}: {
  f: ForecastResult;
  options: ForecastOptions;
  onChange: (o: ForecastOptions) => void;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <Sliders size={16} className="text-[var(--accent)]" />
        <h2 className="text-sm font-semibold">What-if simulator</h2>
      </div>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
        Toggle actions and watch the forecast respond.
      </p>

      <div className="mt-3 space-y-2">
        <Toggle
          on={!!options.chaseRecommended}
          onClick={() =>
            onChange({ ...options, chaseRecommended: !options.chaseRecommended })
          }
          title="Chase the recommended invoices"
          desc="Assume the flagged receivables get paid early."
        />
        <Toggle
          on={!!options.deferNonEssential}
          onClick={() =>
            onChange({ ...options, deferNonEssential: !options.deferNonEssential })
          }
          title="Defer non-essential expenses"
          desc="Push out marketing / discretionary spend this cycle."
        />
      </div>

      <div
        className={`mt-3 rounded-xl px-4 py-3 text-sm ${
          f.shortfall
            ? "bg-[var(--danger-soft)] text-[var(--danger)]"
            : "bg-[var(--positive-soft)] text-[var(--positive)]"
        }`}
      >
        {f.shortfall ? (
          <>
            Still short: <strong>{inr(f.shortfall.amount)}</strong> below buffer on{" "}
            <strong>{shortDate(f.shortfall.date)}</strong>.
          </>
        ) : (
          <>✓ Covered — cash stays above your safety buffer.</>
        )}
      </div>
    </div>
  );
}
