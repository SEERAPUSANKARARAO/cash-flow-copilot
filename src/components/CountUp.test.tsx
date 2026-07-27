import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CountUp from "./CountUp";
import { inr } from "@/lib/format";

// With reduced-motion (mocked in vitest.setup) the animation resolves to its
// final value synchronously, so we can assert the settled output.
describe("CountUp", () => {
  it("renders the final formatted value", () => {
    render(<CountUp value={380000} format={inr} />);
    expect(screen.getByText("₹3,80,000")).toBeInTheDocument();
  });

  it("handles negative targets", () => {
    render(<CountUp value={-20000} format={inr} />);
    expect(screen.getByText("-₹20,000")).toBeInTheDocument();
  });
});
