import { describe, expect, it } from "vitest";
import { formatDate, formatMonths } from "./format";

describe("formatMonths", () => {
  it("never prints 12 leftover months", () => {
    expect(formatMonths(23.7)).toBe("2 años");
    expect(formatMonths(11.6)).toBe("1 año");
  });
  it("handles pure months, pure years and mixes", () => {
    expect(formatMonths(5)).toBe("5 meses");
    expect(formatMonths(1)).toBe("1 mes");
    expect(formatMonths(0)).toBe("0 meses");
    expect(formatMonths(300)).toBe("25 años");
    expect(formatMonths(13)).toBe("1 año y 1 mes");
  });
  it("returns a dash for non-finite input", () => {
    expect(formatMonths(NaN)).toBe("—");
  });
});

describe("formatDate", () => {
  it("keeps the calendar day regardless of timezone", () => {
    expect(formatDate("2026-01-01")).toContain("01");
    expect(formatDate("2026-01-01")).toContain("2026");
  });
});
