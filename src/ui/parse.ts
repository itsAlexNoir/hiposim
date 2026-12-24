/**
 * Parses what a Spanish-speaking user types: "3,2" and "3.2" are both 3.2;
 * "200.000" / "1.250,50" use the dot as a thousands separator. Returns NaN
 * for anything that isn't a complete number ("", "-", "3,").
 */
export function parseNumberEs(raw: string): number {
  let s = raw.trim().replace(/\s|€|%/g, "");
  if (s === "" || s === "-" || s === "+") return NaN;
  const hasComma = s.includes(",");
  const dots = (s.match(/\./g) ?? []).length;
  if (hasComma) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (dots > 1 || /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
    // "200.000" — dots as thousands separators
    s = s.replace(/\./g, "");
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) || /\.$/.test(s)) return NaN;
  return Number(s);
}

