"use client";

import { useRef, useState } from "react";
import { Plus, ScanLine, Loader2 } from "lucide-react";
import type { Invoice } from "@/lib/types";
import { extractInvoice, extractText } from "@/lib/api";

// Add days to an ISO date (browser-side).
function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function AddInvoiceForm({
  asOf,
  onAdd,
}: {
  asOf: string;
  onAdd: (inv: Invoice) => void;
}) {
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(addDays(asOf, 30));
  const [email, setEmail] = useState("");
  const [invId, setInvId] = useState("");
  const [msg, setMsg] = useState("");
  const [reading, setReading] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const scanRef = useRef<HTMLInputElement>(null);

  async function handleScan(file: File) {
    setReading(true);
    setScanMsg("");
    try {
      const isPdf =
        file.type.includes("pdf") || file.name.toLowerCase().endsWith(".pdf");
      let x;
      if (isPdf) {
        x = await extractInvoice(file);
      } else {
        // Photo → OCR in the browser (no vision model needed), then extract.
        const Tesseract = (await import("tesseract.js")).default;
        const { data } = await Tesseract.recognize(file, "eng");
        x = await extractText(data.text || "");
      }
      if (x.error) {
        setScanMsg(x.error);
      } else {
        if (x.customer) setCustomer(x.customer);
        if (x.amount) setAmount(String(x.amount));
        if (x.dueDate) setDueDate(x.dueDate);
        if (x.email) setEmail(x.email);
        setScanMsg("ok");
        setMsg("");
      }
    } catch {
      setScanMsg("Couldn't read that file. Try a clear PDF, or type it in.");
    } finally {
      setReading(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!customer.trim() || !amt || !dueDate) {
      setMsg("error");
      return;
    }
    const id = invId.trim() || `INV-${Date.now().toString().slice(-5)}`;
    const inv: Invoice = {
      id,
      customer: customer.trim(),
      email: email.trim() || "unknown@example.com",
      amount: amt,
      issueDate: asOf,
      dueDate,
      status: dueDate < asOf ? "overdue" : "outstanding",
    };
    onAdd(inv);
    setCustomer("");
    setAmount("");
    setDueDate(addDays(asOf, 30));
    setEmail("");
    setInvId("");
    setMsg(`added:${id}`);
  }

  const field =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";
  const label = "mb-1 block text-xs font-medium text-[var(--text-muted)]";

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <Plus size={16} className="text-[var(--accent)]" />
        <h2 className="text-sm font-semibold">Add an invoice</h2>
      </div>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
        Scan an invoice and AI fills it in — or just type it. The forecast updates instantly.
      </p>

      {/* AI scan: upload a photo/PDF, the backend extracts the fields */}
      <input
        ref={scanRef}
        type="file"
        accept="image/*,.pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleScan(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => scanRef.current?.click()}
        disabled={reading}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3 text-sm font-medium text-[var(--accent)] transition hover:opacity-90 disabled:opacity-60"
      >
        {reading ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Reading invoice…
          </>
        ) : (
          <>
            <ScanLine size={16} /> Scan an invoice (photo or PDF) — AI fills it in
          </>
        )}
      </button>
      {scanMsg === "ok" && (
        <p className="mt-2 text-xs text-[var(--positive)]">
          ✓ Read by AI — check the fields below, then add.
        </p>
      )}
      {scanMsg && scanMsg !== "ok" && (
        <p className="mt-2 text-xs text-[var(--danger)]">{scanMsg}</p>
      )}

      <div className="my-3 flex items-center gap-3 text-xs text-[var(--text-muted)]">
        <span className="h-px flex-1 bg-[var(--border)]" />
        or enter manually
        <span className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <form onSubmit={submit}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className={label}>
              Customer <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              className={field}
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="e.g. Sharma Traders"
            />
          </div>
          <div>
            <label className={label}>
              Amount (₹) <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              className={field}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="numeric"
              placeholder="40000"
            />
          </div>
          <div>
            <label className={label}>
              Due date <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              type="date"
              className={field}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div>
            <label className={label}>Email (optional)</label>
            <input
              className={field}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="for reminders"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            className={`${field} max-w-[180px]`}
            value={invId}
            onChange={(e) => setInvId(e.target.value)}
            placeholder="Invoice ID (auto)"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus size={15} /> Add invoice
          </button>
          {msg === "error" && (
            <span className="text-xs text-[var(--danger)]">
              Customer, amount and due date are required.
            </span>
          )}
          {msg.startsWith("added:") && (
            <span className="text-xs text-[var(--positive)]">
              Added {msg.slice(6)} — forecast updated.
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
