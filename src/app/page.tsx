"use client";

import { useEffect, useState } from "react";
import { Wallet, AlertTriangle, Loader2 } from "lucide-react";
import type {
  BusinessData,
  ForecastOptions,
  ForecastResult,
  Invoice,
} from "@/lib/types";
import { API_BASE, fetchDemoData, fetchForecast } from "@/lib/api";
import { inr, longDate, shortDate } from "@/lib/format";
import CountUp from "@/components/CountUp";
import ForecastChart from "@/components/ForecastChart";
import AdvisoryPanel from "@/components/AdvisoryPanel";
import WhatIfControls from "@/components/WhatIfControls";
import LearnedDelays from "@/components/LearnedDelays";
import InvoiceTable from "@/components/InvoiceTable";
import AddInvoiceForm from "@/components/AddInvoiceForm";
import CsvUpload from "@/components/CsvUpload";

export default function Home() {
  const [data, setData] = useState<BusinessData | null>(null);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [whatIf, setWhatIf] = useState<ForecastOptions>({});
  const [isCustom, setIsCustom] = useState(false);
  const [error, setError] = useState("");

  // Load the demo business from the backend on mount.
  useEffect(() => {
    const ac = new AbortController();
    fetchDemoData(ac.signal)
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError") setError("connect");
      });
    return () => ac.abort();
  }, []);

  // (Re)compute the forecast on the backend whenever data or the what-if levers change.
  useEffect(() => {
    if (!data) return;
    const ac = new AbortController();
    fetchForecast(data, whatIf, ac.signal)
      .then(setForecast)
      .catch((e) => {
        if (e.name !== "AbortError") setError("forecast");
      });
    return () => ac.abort();
  }, [data, whatIf]);

  function handleInvoices(invoices: Invoice[]) {
    setData((prev) => (prev ? { ...prev, invoices } : prev));
    setIsCustom(true);
  }

  function handleReset() {
    setError("");
    fetchDemoData().then(setData).catch(() => setError("connect"));
    setIsCustom(false);
  }

  function handleAddInvoices(invs: Invoice[]) {
    if (!invs.length) return;
    setData((prev) => (prev ? { ...prev, invoices: [...prev.invoices, ...invs] } : prev));
    setIsCustom(true);
  }

  function handleRemoveInvoice(id: string) {
    setData((prev) =>
      prev ? { ...prev, invoices: prev.invoices.filter((i) => i.id !== id) } : prev,
    );
    setIsCustom(true);
  }

  function handleEditInvoice(
    id: string,
    patch: { customer: string; amount: number; dueDate: string; email: string },
  ) {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        invoices: prev.invoices.map((i) => {
          if (i.id !== id) return i;
          const status =
            i.status === "paid"
              ? "paid"
              : patch.dueDate < prev.asOf
                ? "overdue"
                : "outstanding";
          return { ...i, ...patch, status };
        }),
      };
    });
    setIsCustom(true);
  }

  const header = (
    <header className="mb-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--on-accent)]">
          <Wallet size={17} />
        </div>
        <span className="display text-[15px] font-semibold tracking-tight">Cash-Flow Copilot</span>
      </div>
      <div className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--text-muted)]">
        HackLabify V1.0
      </div>
    </header>
  );

  // Backend unreachable — show a clear, actionable message.
  if (error === "connect") {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {header}
        <div className="card flex items-start gap-3 p-6">
          <AlertTriangle className="mt-0.5 text-[var(--danger)]" size={20} />
          <div className="text-sm">
            <p className="font-semibold">Can&apos;t reach the backend.</p>
            <p className="mt-1 text-[var(--text-muted)]">
              The UI talks to the Python API at{" "}
              <code className="font-mono">{API_BASE}</code>. Start it, then reload:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[var(--surface-2)] px-3 py-2 font-mono text-xs">
              cd backend && uv run main.py
            </pre>
          </div>
        </div>
      </main>
    );
  }

  // Initial load.
  if (!data || !forecast) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {header}
        <div className="card flex items-center justify-center gap-3 p-16 text-[var(--text-muted)]">
          <Loader2 className="animate-spin" size={18} />
          <span className="text-sm">Loading forecast from the backend…</span>
        </div>
      </main>
    );
  }

  const f = forecast;
  const averters = f.rankedInvoices.filter((i) => i.avertsShortfall);
  const fix = !f.shortfall
    ? ""
    : averters.length === 1
      ? `Chase ${averters[0].customer}'s ${inr(averters[0].amount)} and you clear it.`
      : averters.length > 1
        ? `Chase ${averters.length} invoices (${inr(f.recommendedChase.broughtForward)}) and you clear it.`
        : "Collecting your overdue invoices earlier is the fastest lever.";

  const stats = [
    { label: "Cash today", value: f.openingBalance, sub: `as of ${shortDate(f.asOf)}` },
    {
      label: "Low point",
      value: f.minBalance,
      sub: shortDate(f.minBalanceDate),
      tone: f.shortfall ? "danger" : "ok",
    },
    {
      label: f.shortfall ? "Below safe line" : "Headroom",
      value: f.shortfall ? f.shortfall.amount : f.minBalance - f.safetyBuffer,
      sub: `safe line ${inr(f.safetyBuffer)}`,
      tone: f.shortfall ? "danger" : "ok",
    },
    {
      label: "Owed to you",
      value: f.overdueTotal + f.outstandingTotal,
      sub: `DSO ≈ ${f.dso}d`,
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {header}

      <div className="space-y-6">
        {/* Hero — lead with the one fact that matters: the day you run short. */}
        <section className="reveal">
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--text-muted)]">
            {data.businessName} · cash runway · as of {longDate(data.asOf)}
          </div>
          {f.shortfall ? (
            <>
              <h1 className="display mt-3 text-4xl font-semibold leading-[1.03] sm:text-[3.4rem]">
                You run short on{" "}
                <span className="text-[var(--danger)]">{shortDate(f.minBalanceDate)}</span>.
              </h1>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--text-muted)]">
                Cash falls to{" "}
                <span className="display font-semibold tabular-nums text-[var(--text)]">
                  <CountUp value={f.minBalance} format={inr} />
                </span>{" "}
                —{" "}
                <span className="text-[var(--danger)]">
                  <CountUp value={f.shortfall.amount} format={inr} /> below
                </span>{" "}
                your safe line.
              </p>
              {fix && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2 text-sm">
                  <span className="text-[var(--accent)]">→</span>
                  <span>{fix}</span>
                </p>
              )}
            </>
          ) : (
            <>
              <h1 className="display mt-3 text-4xl font-semibold leading-[1.03] sm:text-[3.4rem]">
                You&apos;re covered.
              </h1>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--text-muted)]">
                Cash stays above your safe line — low point{" "}
                <span className="display font-semibold tabular-nums text-[var(--text)]">
                  <CountUp value={f.minBalance} format={inr} />
                </span>{" "}
                on {longDate(f.minBalanceDate)}.
              </p>
            </>
          )}
          <div className="threshold-rule mt-7" />
        </section>

        {/* Supporting stats (demoted from hero to a quiet strip). */}
        <div className="reveal reveal-1 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[var(--border)] sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-[var(--surface)] p-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {s.label}
              </div>
              <div
                className={`display mt-1.5 text-xl font-semibold tabular-nums ${
                  s.tone === "danger"
                    ? "text-[var(--danger)]"
                    : s.tone === "ok"
                      ? "text-[var(--positive)]"
                      : "text-[var(--text)]"
                }`}
              >
                <CountUp value={s.value} format={inr} />
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{s.sub}</div>
            </div>
          ))}
        </div>

        <div className="reveal reveal-2 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ForecastChart f={forecast} />
          </div>
          <div className="lg:col-span-2">
            <AdvisoryPanel data={data} options={whatIf} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <WhatIfControls f={forecast} options={whatIf} onChange={setWhatIf} />
          <LearnedDelays f={forecast} />
        </div>

        <InvoiceTable
          invoices={forecast.rankedInvoices}
          businessName={data.businessName}
          onRemove={handleRemoveInvoice}
          onEdit={handleEditInvoice}
        />

        <AddInvoiceForm asOf={data.asOf} onSubmit={handleAddInvoices} />

        <CsvUpload
          asOf={data.asOf}
          onInvoices={handleInvoices}
          onReset={handleReset}
          isCustom={isCustom}
        />

        <footer className="pt-2 text-center text-xs text-[var(--text-muted)]">
          Frontend (Next.js) is pure UI · all forecasting &amp; AI run on the Python/FastAPI
          backend. AI uses Groq (Llama 3.3) when a key is set, else a deterministic fallback.
        </footer>
      </div>
    </main>
  );
}
