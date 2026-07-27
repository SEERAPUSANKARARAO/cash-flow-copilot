import { describe, expect, it } from "vitest";
import { inr, inrCompact, longDate, shortDate } from "./format";

describe("inr", () => {
  it("formats with Indian grouping", () => {
    expect(inr(380000)).toBe("₹3,80,000");
    expect(inr(1005000)).toBe("₹10,05,000");
    expect(inr(12000000)).toBe("₹1,20,00,000");
  });
  it("handles negatives and zero", () => {
    expect(inr(-20000)).toBe("-₹20,000");
    expect(inr(0)).toBe("₹0");
  });
  it("rounds to whole rupees", () => {
    expect(inr(45750.5)).toBe("₹45,751");
  });
  it("is robust to NaN/Infinity", () => {
    expect(inr(NaN)).toBe("₹0");
    expect(inr(Infinity)).toBe("₹0");
  });
});

describe("inrCompact", () => {
  it("uses lakh/crore for tight spaces", () => {
    expect(inrCompact(310000)).toBe("₹3.1L");
    expect(inrCompact(12000000)).toBe("₹1.2Cr");
    expect(inrCompact(5000)).toBe("₹5k");
    expect(inrCompact(999)).toBe("₹999");
  });
  it("keeps the sign", () => {
    expect(inrCompact(-20000)).toBe("-₹20k");
  });
  it("is robust to NaN", () => {
    expect(inrCompact(NaN)).toBe("₹0");
  });
});

describe("dates", () => {
  it("shortDate -> d Mon", () => {
    expect(shortDate("2026-08-12")).toBe("12 Aug");
    expect(shortDate("2026-01-01")).toBe("1 Jan");
  });
  it("longDate adds the year", () => {
    expect(longDate("2026-08-12")).toBe("12 Aug 2026");
  });
  it("returns the input unchanged when malformed", () => {
    expect(shortDate("not-a-date")).toBe("not-a-date");
  });
});
