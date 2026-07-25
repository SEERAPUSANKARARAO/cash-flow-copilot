"use client";

import { useCallback, useEffect, useState } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import type { ForecastResult } from "@/lib/forecast";
import type { AdvisoryRequest } from "@/app/api/advisory/route";
import { apiUrl } from "@/lib/api";

export default function AdvisoryPanel({
  f,
  businessName,
  deferrableExpenses,
}: {
  f: ForecastResult;
  businessName: string;
  deferrableExpenses: { label: string; amount: number; date: string }[];
}) {
  const [advisory, setAdvisory] = useState("");
  const [source, setSource] = useState<"groq" | "mock" | "">("");
  const [loading, setLoading] = useState(true); // start in loading so the effect needn't setState synchronously

  const buildBody = useCallback(
    (): AdvisoryRequest => ({
      businessName,
      asOf: f.asOf,
      openingBalance: f.openingBalance,
      minBalance: f.minBalance,
      minBalanceDate: f.minBalanceDate,
      endingBalance: f.endingBalance,
      safetyBuffer: f.safetyBuffer,
      shortfall: f.shortfall,
      overdueTotal: f.overdueTotal,
      outstandingTotal: f.outstandingTotal,
      dso: f.dso,
      recommended: f.rankedInvoices
        .filter((i) => i.recommended)
        .map((i) => ({
          id: i.id,
          customer: i.customer,
          amount: i.amount,
          expectedDate: i.expectedDate,
          daysLate: i.daysLate,
          avertsShortfall: i.avertsShortfall,
        })),
      deferrableExpenses,
      broughtForward: f.recommendedChase.broughtForward,
      avertsShortfall: f.recommendedChase.avertsShortfall,
    }),
    [f, businessName, deferrableExpenses],
  );

  // Fetch helper — every setState happens AFTER an await, so this is safe to
  // call from an effect without tripping react-hooks/set-state-in-effect.
  const call = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(apiUrl("/api/advisory"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildBody()),
          signal,
        });
        const data = await res.json();
        if (signal?.aborted) return;
        setAdvisory(data.advisory);
        setSource(data.source);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setAdvisory("Could not generate advisory. Please try again.");
        setSource("");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [buildBody],
  );

  useEffect(() => {
    const ac = new AbortController();
    // Data-fetch on mount / when inputs change. `call` performs every setState
    // AFTER an await, so there is no synchronous cascading render — the lint
    // heuristic can't see through the async boundary, so it's disabled here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    call(ac.signal);
    return () => ac.abort();
  }, [call]);

  function refresh() {
    setLoading(true); // in an event handler — allowed
    call();
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--accent-soft)] px-5 py-3">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[var(--accent)]" />
          <h2 className="text-sm font-semibold">AI advisory · this week</h2>
          {source && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
              {source === "groq" ? "Groq · Llama 3.3" : "demo mode"}
            </span>
          )}
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>
      <div className="px-5 py-4">
        {loading && !advisory ? (
          <div className="space-y-2">
            <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--surface-2)]" />
            <div className="h-3 w-full animate-pulse rounded bg-[var(--surface-2)]" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--surface-2)]" />
          </div>
        ) : (
          <div className="space-y-3 text-sm leading-relaxed text-[var(--text)]">
            {advisory.split("\n\n").map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
