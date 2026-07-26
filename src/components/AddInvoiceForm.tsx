"use client";

import { useRef, useState } from "react";
import { Plus, ScanLine, Loader2 } from "lucide-react";
import type { Invoice } from "@/lib/types";
import { extractInvoice, extractText, type ExtractedInvoice } from "@/lib/api";

// Add days to an ISO date (browser-side).
function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function AddInvoiceForm({
  asOf,
  onAdd,
  onAddMany,
}: {
  asOf: string;
  onAdd: (inv: Invoice) => void;
  onAddMany: (invs: Invoice[]) => void;
}) {
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(addDays(asOf, 30));
  const [email, setEmail] = useState("");
  const [invId, setInvId] = useState("");
  const [msg, setMsg] = useState("");
  const [reading, setReading] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const [progress, setProgress] = useState("");
  const scanRef = useRef<HTMLInputElement>(null);

  // Build an Invoice from a set of fields (used by manual add + batch scan).
  function build(fields: {
    id?: string;
    customer: string;
    email?: string | null;
    amount: number;
    dueDate?: string | null;
  }, i = 0): Invoice {
    const due = fields.dueDate || addDays(asOf, 30);
    return {
      id: fields.id?.trim() || `INV-${(Date.now() + i).toString().slice(-6)}`,
      customer: fields.customer.trim(),
      email: (fields.email || "").trim() || "unknown@example.com",
      amount: fields.amount,
      issueDate: asOf,
      dueDate: due,
      status: due < asOf ? "overdue" : "outstanding",
    };
  }

  async function extractOne(file: File): Promise<ExtractedInvoice | null> {
    try {
      const isPdf =
        file.type.includes("pdf") || file.name.toLowerCase().endsWith(".pdf");
      if (isPdf) return await extractInvoice(file);
      const Tesseract = (await import("tesseract.js")).default;
      const { data } = await Tesseract.recognize(file, "eng");
      return await extractText(data.text || "");
    } catch {
      return null;
    }
  }

  // One file → extract and pre-fill the form for review.
  async function scanSingle(file: File) {
    setReading(true);
    setScanMsg("");
    const x = await extractOne(file);
    setReading(false);
    if (!x || x.error) {
      setScanMsg(x?.error || "Couldn't read that file. Try a clear PDF, or type it in.");
      return;
    }
    if (x.customer) setCustomer(x.customer);
    if (x.amount) setAmount(String(x.amount));
    if (x.dueDate) setDueDate(x.dueDate);
    if (x.email) setEmail(x.email);
    setScanMsg("ok");
    setMsg("");
  }

  // Many files → extract each and add them all.
  async function scanBatch(files: File[]) {
    setReading(true);
    setScanMsg("");
    const invoices: Invoice[] = [];
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      setProgress(`Reading ${i + 1} of ${files.length}…`);
      const x = await extractOne(files[i]);
      if (x && !x.error && x.customer && x.amount) {
        invoices.push(build({ customer: x.customer, email: x.email, amount: x.amount, dueDate: x.dueDate }, i));
      } else {
        failed += 1;
      }
    }
    setProgress("");
    setReading(false);
    if (invoices.length) onAddMany(invoices);
    setScanMsg(
      `Added ${invoices.length} invoice${invoices.length === 1 ? "" : "s"}` +
        (failed ? ` · ${failed} couldn't be read` : "") +
        " — forecast updated.",
    );
  }

  function handleFiles(files: File[]) {
    if (files.length === 1) scanSingle(files[0]);
    else scanBatch(files);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!customer.trim() || !amt || !dueDate) {
      setMsg("error");
      return;
    }
    const inv = build({ id: invId, customer, email, amount: amt, dueDate });
    onAdd(inv);
    setCustomer("");
    setAmount("");
    setDueDate(addDays(asOf, 30));
    setEmail("");
    setInvId("");
    setMsg(`added:${inv.id}`);
    setScanMsg("");
  }

  const field =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]";
  const label = "mb-1 block text-xs font-medium text-[var(--text-muted)]";

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2">
        <Plus size={16} className="text-[var(--accent)]" />
        <h2 className="text-sm font-semibold">Add invoices</h2>
      </div>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
        Scan a stack of invoices and AI reads them all — or add one by typing. The forecast
        updates instantly.
      </p>

      {/* AI scan: upload one or many photos/PDFs */}
      <input
        ref={scanRef}
        type="file"
        accept="image/*,.pdf,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          const fs = Array.from(e.target.files || []);
          if (fs.length) handleFiles(fs);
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
            <Loader2 size={16} className="animate-spin" /> {progress || "Reading invoice…"}
          </>
        ) : (
          <>
            <ScanLine size={16} /> Scan invoices (one or many — photo or PDF)
          </>
        )}
      </button>
      {scanMsg === "ok" && (
        <p className="mt-2 text-xs text-[var(--positive)]">
          ✓ Read by AI — check the fields below, then add.
        </p>
      )}
      {scanMsg && scanMsg !== "ok" && (
        <p
          className={`mt-2 text-xs ${
            scanMsg.startsWith("Added") ? "text-[var(--positive)]" : "text-[var(--danger)]"
          }`}
        >
          {scanMsg}
        </p>
      )}

      <div className="my-3 flex items-center gap-3 text-xs text-[var(--text-muted)]">
        <span className="h-px flex-1 bg-[var(--border)]" />
        or enter one manually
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
