"use client";

import { useCallback, useEffect, useState } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import type { BusinessData, ForecastOptions } from "@/lib/types";
import { fetchAdvisory } from "@/lib/api";

export default function AdvisoryPanel({
  data,
  options,
}: {
  data: BusinessData;
  options: ForecastOptions;
}) {
  const [advisory, setAdvisory] = useState("");
  const [source, setSource] = useState<"groq" | "mock" | "">("");
  const [loading, setLoading] = useState(true);

  // Every setState happens after an await, so this is safe to call from an effect.
  const call = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const d = await fetchAdvisory(data, options, signal);
        if (signal?.aborted) return;
        setAdvisory(d.advisory);
        setSource(d.source);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setAdvisory("Could not generate advisory. Please try again.");
        setSource("");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [data, options],
  );

  useEffect(() => {
    const ac = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    call(ac.signal);
    return () => ac.abort();
  }, [call]);

  function refresh() {
    setLoading(true);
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
