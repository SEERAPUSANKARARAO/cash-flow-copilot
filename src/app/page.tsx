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
import KpiCards from "@/components/KpiCards";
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

  function handleAddInvoice(inv: Invoice) {
    setData((prev) => (prev ? { ...prev, invoices: [...prev.invoices, inv] } : prev));
    setIsCustom(true);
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
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
          <Wallet size={22} />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Cash-Flow Copilot</h1>
          <p className="text-sm text-[var(--text-muted)]">
            {data?.businessName ?? "Loading…"} · predicts the crunch, drafts the chase
          </p>
        </div>
      </div>
      <div className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
        HackLabify V1.0 · AI Innovation Sprint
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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {header}

      <div className="space-y-6">
        <KpiCards f={forecast} />

        <div className="grid gap-6 lg:grid-cols-5">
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

        <AddInvoiceForm
          asOf={data.asOf}
          onAdd={handleAddInvoice}
          onAddMany={handleAddInvoices}
        />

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
