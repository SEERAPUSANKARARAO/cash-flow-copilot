import { describe, expect, it } from "vitest";
import { parseInvoicesCsv, SAMPLE_CSV } from "./csv";

const ASOF = "2026-07-20";

describe("parseInvoicesCsv", () => {
  it("parses the bundled sample", () => {
    const { invoices } = parseInvoicesCsv(SAMPLE_CSV, ASOF);
    expect(invoices).toHaveLength(3);
    expect(invoices[0]).toMatchObject({
      id: "INV-2001",
      customer: "Sunrise Cafe",
      amount: 120000,
      status: "overdue",
    });
  });

  it("normalizes messy headers (case/space insensitive) and aliases", () => {
    const csv = "Client, Amount ,Due\nAcme,50000,2026-09-01";
    const { invoices } = parseInvoicesCsv(csv, ASOF);
    expect(invoices[0].customer).toBe("Acme");
    expect(invoices[0].amount).toBe(50000);
  });

  it("normalizes dd/mm/yyyy dates to ISO", () => {
    const csv = "customer,amount,dueDate\nAcme,50000,05/09/2026";
    const { invoices } = parseInvoicesCsv(csv, ASOF);
    expect(invoices[0].dueDate).toBe("2026-09-05");
  });

  it("parses Indian-grouped amounts", () => {
    const csv = "customer,amount,dueDate\nAcme,\"1,20,000\",2026-09-01";
    const { invoices } = parseInvoicesCsv(csv, ASOF);
    expect(invoices[0].amount).toBe(120000);
  });

  it("infers status from due date vs asOf when omitted", () => {
    const csv =
      "customer,amount,dueDate\nPast,1000,2026-07-01\nFuture,1000,2026-08-30";
    const { invoices } = parseInvoicesCsv(csv, ASOF);
    expect(invoices[0].status).toBe("overdue");
    expect(invoices[1].status).toBe("outstanding");
  });

  it("skips blank rows and flags missing fields", () => {
    const csv = "customer,amount,dueDate\n,,\nAcme,,2026-09-01";
    const { invoices, errors } = parseInvoicesCsv(csv, ASOF);
    expect(invoices).toHaveLength(1); // blank row dropped
    expect(invoices[0].customer).toBe("Acme");
    expect(errors.some((e) => /amount/i.test(e))).toBe(true);
  });

  it("supplies safe defaults for id and email", () => {
    const csv = "customer,amount,dueDate\nAcme,50000,2026-09-01";
    const { invoices } = parseInvoicesCsv(csv, ASOF);
    expect(invoices[0].id).toMatch(/^CSV-/);
    expect(invoices[0].email).toBe("unknown@example.com");
  });
});
