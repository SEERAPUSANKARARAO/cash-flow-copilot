"use client";

import { useState } from "react";
import { Mail, Check, X, Sparkles, RefreshCw, Pencil } from "lucide-react";
import type { RankedInvoice, Tone } from "@/lib/types";
import { inr, shortDate } from "@/lib/format";
import { draftEmail } from "@/lib/api";

const statusStyle: Record<string, string> = {
  overdue: "bg-[var(--danger-soft)] text-[var(--danger)]",
  outstanding: "bg-[var(--warning-soft)] text-[var(--warning)]",
  paid: "bg-[var(--positive-soft)] text-[var(--positive)]",
};

export default function InvoiceTable({
  invoices,
  businessName,
  onRemove,
  onEdit,
}: {
  invoices: RankedInvoice[];
  businessName: string;
  onRemove?: (id: string) => void;
  onEdit?: (
    id: string,
    patch: { customer: string; amount: number; dueDate: string; email: string },
  ) => void;
}) {
  const [active, setActive] = useState<RankedInvoice | null>(null);
  const [tone, setTone] = useState<Tone>("friendly");
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(
    null,
  );
  const [source, setSource] = useState<"groq" | "mock" | "">("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<Set<string>>(new Set());

  // Inline row editing.
  const [editId, setEditId] = useState<string | null>(null);
  const [ed, setEd] = useState({ customer: "", amount: "", dueDate: "", email: "" });

  function startEdit(inv: RankedInvoice) {
    setEditId(inv.id);
    setEd({
      customer: inv.customer,
      amount: String(inv.amount),
      dueDate: inv.dueDate,
      email: inv.email,
    });
  }

  function saveEdit(id: string) {
    const amt = Number(ed.amount);
    if (!ed.customer.trim() || !amt || !ed.dueDate) return;
    onEdit?.(id, {
      customer: ed.customer.trim(),
      amount: amt,
      dueDate: ed.dueDate,
      email: ed.email.trim(),
    });
    setEditId(null);
  }

  const cellInput =
    "w-full rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-sm outline-none focus:border-[var(--accent)]";

  async function openDraft(inv: RankedInvoice, nextTone: Tone) {
    setActive(inv);
    setTone(nextTone);
    setDraft(null);
    setLoading(true);
    try {
      const data = await draftEmail({
        businessName,
        tone: nextTone,
        invoice: {
          id: inv.id,
          customer: inv.customer,
          email: inv.email,
          amount: inv.amount,
          dueDate: inv.dueDate,
          daysLate: inv.daysLate,
          status: inv.status,
        },
      });
      setDraft({ subject: data.subject, body: data.body });
      setSource(data.source);
    } catch {
      setDraft({ subject: "Error", body: "Could not draft the email." });
      setSource("");
    } finally {
      setLoading(false);
    }
  }

  function close() {
    setActive(null);
    setDraft(null);
  }

  function approveSend() {
    if (active) {
      setSent((prev) => new Set(prev).add(active.id));
    }
    close();
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
        <h2 className="text-sm font-semibold">Receivables · ranked to chase</h2>
        <span className="text-xs text-[var(--text-muted)]">
          <span className="text-[var(--accent)]">◆</span> recommended · ✎ edit · ✕ remove
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wide text-[var(--text-muted)]">
              <th className="px-5 py-2.5 font-medium">Invoice</th>
              <th className="px-3 py-2.5 font-medium">Customer</th>
              <th className="px-3 py-2.5 text-right font-medium">Amount</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">Expected</th>
              <th className="px-5 py-2.5 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => {
              const editing = editId === inv.id;
              return (
                <tr
                  key={inv.id}
                  className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-2)]"
                >
                  <td className="px-5 py-3 font-mono text-xs">
                    {inv.recommended && (
                      <span className="mr-1.5 text-[var(--accent)]">◆</span>
                    )}
                    {inv.id}
                  </td>
                  <td className="px-3 py-3">
                    {editing ? (
                      <input
                        className={cellInput}
                        value={ed.customer}
                        onChange={(e) => setEd({ ...ed, customer: e.target.value })}
                      />
                    ) : (
                      inv.customer
                    )}
                  </td>
                  <td className="px-3 py-3 text-right font-medium tabular-nums">
                    {editing ? (
                      <input
                        className={`${cellInput} text-right`}
                        value={ed.amount}
                        inputMode="numeric"
                        onChange={(e) =>
                          setEd({ ...ed, amount: e.target.value.replace(/[^0-9.]/g, "") })
                        }
                      />
                    ) : (
                      inr(inv.amount)
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyle[inv.status]}`}
                    >
                      {inv.status}
                      {inv.daysLate > 0 && ` · ${inv.daysLate}d`}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-[var(--text-muted)]">
                    {editing ? (
                      <input
                        type="date"
                        title="Due date"
                        className={cellInput}
                        value={ed.dueDate}
                        onChange={(e) => setEd({ ...ed, dueDate: e.target.value })}
                      />
                    ) : (
                      shortDate(inv.expectedDate)
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {editing ? (
                        <>
                          <button
                            onClick={() => saveEdit(inv.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--on-accent)] transition hover:opacity-90"
                          >
                            <Check size={13} /> Save
                          </button>
                          <button
                            onClick={() => setEditId(null)}
                            className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          {sent.has(inv.id) ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--positive)]">
                              <Check size={14} /> Sent
                            </span>
                          ) : (
                            <button
                              onClick={() => openDraft(inv, "friendly")}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              <Sparkles size={13} /> Draft reminder
                            </button>
                          )}
                          {onEdit && (
                            <button
                              onClick={() => startEdit(inv)}
                              title="Edit invoice"
                              aria-label={`Edit ${inv.id}`}
                              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          {onRemove && (
                            <button
                              onClick={() => onRemove(inv.id)}
                              title="Remove invoice"
                              aria-label={`Remove ${inv.id}`}
                              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Draft modal */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={close}
        >
          <div
            className="card w-full max-w-lg p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-[var(--accent)]" />
                <h3 className="text-sm font-semibold">
                  Reminder — {active.id} · {active.customer}
                </h3>
                {source && (
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    {source === "groq" ? "Groq" : "demo"}
                  </span>
                )}
              </div>
              <button
                onClick={close}
                className="text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-3 flex gap-1.5">
              {(["friendly", "firm", "final"] as Tone[]).map((t) => (
                <button
                  key={t}
                  onClick={() => openDraft(active, t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                    tone === t
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {t}
                </button>
              ))}
              <span className="ml-auto self-center text-xs text-[var(--text-muted)]">
                to {active.email}
              </span>
            </div>

            {loading || !draft ? (
              <div className="mt-4 space-y-2">
                <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--surface-2)]" />
                <div className="h-24 w-full animate-pulse rounded bg-[var(--surface-2)]" />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  value={draft.subject}
                  onChange={(e) =>
                    setDraft({ ...draft, subject: e.target.value })
                  }
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-medium"
                />
                <textarea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  rows={9}
                  className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm leading-relaxed"
                />
              </div>
            )}

            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={() => openDraft(active, tone)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                Regenerate
              </button>
              <div className="flex gap-2">
                <button
                  onClick={close}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  Cancel
                </button>
                <button
                  onClick={approveSend}
                  disabled={loading || !draft}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50"
                >
                  <Check size={15} /> Approve &amp; send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
