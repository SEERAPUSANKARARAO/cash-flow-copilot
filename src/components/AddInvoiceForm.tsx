"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Invoice } from "@/lib/types";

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
        No file needed — just type it in. The forecast updates instantly.
      </p>

      <form onSubmit={submit} className="mt-3">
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
