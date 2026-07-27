import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import AddInvoiceForm from "./AddInvoiceForm";

describe("AddInvoiceForm — staged entry", () => {
  it("stages a manually entered invoice, then submits the batch", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddInvoiceForm asOf="2026-07-20" onSubmit={onSubmit} />);

    await user.type(screen.getByPlaceholderText(/Sharma Traders/i), "Test Co");
    await user.type(screen.getByPlaceholderText("40000"), "50000");
    await user.click(screen.getByRole("button", { name: /Add to list/i }));

    // it appears in the staging table
    expect(screen.getByText("Test Co")).toBeInTheDocument();
    expect(screen.getByText("₹50,000")).toBeInTheDocument();

    // submitting hands the batch up, not before
    expect(onSubmit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Submit .* for analysis/i }));
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0][0]).toMatchObject({
      customer: "Test Co",
      amount: 50000,
      status: "outstanding",
    });
  });

  it("blocks submission of an incomplete manual entry", async () => {
    const user = userEvent.setup();
    render(<AddInvoiceForm asOf="2026-07-20" onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /Add to list/i }));
    expect(screen.getByText(/required/i)).toBeInTheDocument();
    // nothing was staged
    expect(screen.queryByText(/Submit .* for analysis/i)).not.toBeInTheDocument();
  });
});
