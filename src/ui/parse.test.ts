import { describe, expect, it } from "vitest";
import { parseNumberEs } from "./parse";

describe("parseNumberEs", () => {
  it("accepts both decimal separators", () => {
    expect(parseNumberEs("3,2")).toBe(3.2);
    expect(parseNumberEs("3.2")).toBe(3.2);
    expect(parseNumberEs("0,035")).toBe(0.035);
    expect(parseNumberEs("0.035")).toBe(0.035);
  });
  it("reads dots as thousands separators when unambiguous", () => {
    expect(parseNumberEs("200.000")).toBe(200_000);
    expect(parseNumberEs("1.250.000")).toBe(1_250_000);
    expect(parseNumberEs("1.250,50")).toBe(1250.5);
  });
  it("ignores currency/percent symbols and spaces", () => {
    expect(parseNumberEs("200 000 €")).toBe(200_000);
    expect(parseNumberEs("3,5 %")).toBe(3.5);
  });
  it("treats incomplete input as not-a-number (draft stays, nothing is committed)", () => {
    for (const s of ["", "-", "3,", "3.", "abc", "1,2,3"]) expect(parseNumberEs(s)).toBeNaN();
  });
  it("handles negatives", () => {
    expect(parseNumberEs("-0,5")).toBe(-0.5);
  });
});
