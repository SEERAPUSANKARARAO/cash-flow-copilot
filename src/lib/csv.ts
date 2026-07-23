import Papa from "papaparse";
import type { Invoice, InvoiceStatus } from "./types";

// Parse an uploaded invoices CSV into Invoice[]. Expected headers (case- and
// space-insensitive): id, customer, email, amount, issueDate, dueDate, status.
// Missing status is inferred from the due date vs. `asOf`.

const num = (v: unknown) => Number(String(v ?? "").replace(/[^0-9.-]/g, "")) || 0;
const clean = (v: unknown) => String(v ?? "").trim();

function normalizeKey(k: string): string {
  return k.toLowerCase().replace(/[\s_]+/g, "");
}

function normalizeDate(v: string): string {
  const s = clean(v);
  // Already ISO?
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // dd/mm/yyyy or dd-mm-yyyy
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return s;
}

export interface CsvResult {
  invoices: Invoice[];
  errors: string[];
}

export function parseInvoicesCsv(text: string, asOf: string): CsvResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: normalizeKey,
  });

  const errors: string[] = parsed.errors.map((e) => e.message);
  const invoices: Invoice[] = [];

  parsed.data.forEach((row, i) => {
    const customer = clean(row["customer"] ?? row["client"] ?? row["name"]);
    const amount = num(row["amount"] ?? row["total"] ?? row["value"]);
    if (!customer && !amount) return; // skip blank rows

    const dueDate = normalizeDate(row["duedate"] ?? row["due"] ?? "");
    const issueDate =
      normalizeDate(row["issuedate"] ?? row["issued"] ?? row["date"] ?? "") ||
      dueDate;

    let status = clean(row["status"]).toLowerCase() as InvoiceStatus;
    if (status !== "paid" && status !== "outstanding" && status !== "overdue") {
      status =
        dueDate && dueDate < asOf ? "overdue" : "outstanding";
    }

    if (!customer) errors.push(`Row ${i + 2}: missing customer`);
    if (!amount) errors.push(`Row ${i + 2}: missing/zero amount`);

    invoices.push({
      id: clean(row["id"] ?? row["invoice"] ?? row["invoiceno"]) || `CSV-${i + 1}`,
      customer: customer || "Unknown",
      email: clean(row["email"]) || "unknown@example.com",
      amount,
      issueDate: issueDate || asOf,
      dueDate: dueDate || asOf,
      status,
    });
  });

  return { invoices, errors };
}

/** A downloadable sample so users know the expected shape. */
export const SAMPLE_CSV = `id,customer,email,amount,issueDate,dueDate,status
INV-2001,Sunrise Cafe,ap@sunrise.in,120000,2026-06-20,2026-07-20,overdue
INV-2002,Delta Corp,billing@delta.com,260000,2026-07-10,2026-08-09,outstanding
INV-2003,Novena Retail,accounts@novena.in,85000,2026-07-15,2026-08-14,outstanding
`;
