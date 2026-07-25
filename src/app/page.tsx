"use client";

import { useMemo, useState } from "react";
import { Wallet } from "lucide-react";
import { seedData } from "@/lib/data";
import { computeForecast } from "@/lib/forecast";
import type { BusinessData, ForecastOptions, Invoice } from "@/lib/types";
import KpiCards from "@/components/KpiCards";
import ForecastChart from "@/components/ForecastChart";
import AdvisoryPanel from "@/components/AdvisoryPanel";
import WhatIfControls from "@/components/WhatIfControls";
import LearnedDelays from "@/components/LearnedDelays";
import InvoiceTable from "@/components/InvoiceTable";
import CsvUpload from "@/components/CsvUpload";

export default function Home() {
  const [data, setData] = useState<BusinessData>(seedData);
  const [isCustom, setIsCustom] = useState(false);
  const [whatIf, setWhatIf] = useState<ForecastOptions>({});

  const forecast = useMemo(() => computeForecast(data, whatIf), [data, whatIf]);

  const deferrableExpenses = useMemo(
    () =>
      data.expenses
        .filter((e) => !e.essential && e.date >= data.asOf)
        .map((e) => ({ label: e.label, amount: e.amount, date: e.date })),
    [data],
  );

  function handleInvoices(invoices: Invoice[]) {
    setData((prev) => ({ ...prev, invoices }));
    setIsCustom(true);
  }

  function handleReset() {
    setData(seedData);
    setIsCustom(false);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
            <Wallet size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Cash-Flow Copilot
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              {data.businessName} · predicts the crunch, drafts the chase
            </p>
          </div>
        </div>
        <div className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
          HackLabify V1.0 · AI Innovation Sprint
        </div>
      </header>

      <div className="space-y-6">
        <KpiCards f={forecast} />

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ForecastChart f={forecast} />
          </div>
          <div className="lg:col-span-2">
            <AdvisoryPanel
              f={forecast}
              businessName={data.businessName}
              deferrableExpenses={deferrableExpenses}
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <WhatIfControls f={forecast} options={whatIf} onChange={setWhatIf} />
          <LearnedDelays f={forecast} />
        </div>

        <InvoiceTable
          invoices={forecast.rankedInvoices}
          businessName={data.businessName}
        />

        <CsvUpload
          asOf={data.asOf}
          onInvoices={handleInvoices}
          onReset={handleReset}
          isCustom={isCustom}
        />

        <footer className="pt-2 text-center text-xs text-[var(--text-muted)]">
          Demo runs on seeded data. AI advisory &amp; email drafts use Groq
          (Llama 3.3) when <code className="font-mono">GROQ_API_KEY</code> is
          set, otherwise a deterministic fallback so the demo always works.
        </footer>
      </div>
    </main>
  );
}
