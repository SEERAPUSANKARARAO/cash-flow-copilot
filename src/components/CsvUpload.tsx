"use client";

import { useRef, useState } from "react";
import { Upload, RotateCcw, Download } from "lucide-react";
import { parseInvoicesCsv, SAMPLE_CSV } from "@/lib/csv";
import type { Invoice } from "@/lib/types";

export default function CsvUpload({
  asOf,
  onInvoices,
  onReset,
  isCustom,
}: {
  asOf: string;
  onInvoices: (invoices: Invoice[]) => void;
  onReset: () => void;
  isCustom: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string>("");

  async function handleFile(file: File) {
    const text = await file.text();
    const { invoices, errors } = parseInvoicesCsv(text, asOf);
    if (!invoices.length) {
      setMsg("No rows found — check the CSV has the expected columns.");
      return;
    }
    onInvoices(invoices);
    setMsg(
      `Loaded ${invoices.length} invoice${invoices.length === 1 ? "" : "s"}${
        errors.length ? ` · ${errors.length} warning(s)` : ""
      } — forecast updated.`,
    );
  }

  function downloadSample() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "invoices-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold">Import your own invoices</h2>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
        Upload a CSV (id, customer, email, amount, issueDate, dueDate, status)
        to re-run the forecast on your data.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
        <button
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)] transition hover:opacity-90"
        >
          <Upload size={15} /> Upload CSV
        </button>
        <button
          onClick={downloadSample}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <Download size={15} /> Sample CSV
        </button>
        {isCustom && (
          <button
            onClick={() => {
              onReset();
              setMsg("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
          >
            <RotateCcw size={15} /> Reset to demo
          </button>
        )}
      </div>

      {msg && (
        <p className="mt-3 text-xs text-[var(--positive)]">{msg}</p>
      )}
    </div>
  );
}
