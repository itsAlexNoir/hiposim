/** Formatting helpers shared by every tab — Spanish (es-ES) locale throughout. */

// useGrouping: "always" — es-ES's default only groups thousands from
// 10,000 up (8000 € but 16.000 €), which reads as inconsistent right next
// to each other in a financial table. Force grouping from 1,000 up instead.
const eur0 = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  useGrouping: "always",
});
const eur2 = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const num0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
const num2 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2, useGrouping: "always" });

export function formatEUR(value: number, decimals: 0 | 2 = 0): string {
  if (!Number.isFinite(value)) return "—";
  return (decimals === 0 ? eur0 : eur2).format(value);
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${(value * 100).toLocaleString("es-ES", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} %`;
}

export function formatNumber(value: number, decimals: 0 | 2 = 0): string {
  if (!Number.isFinite(value)) return "—";
  return (decimals === 0 ? num0 : num2).format(value);
}

export function formatM2(value: number): string {
  return `${formatNumber(value)} m²`;
}

export function formatEurPerM2(value: number): string {
  return `${formatNumber(value)} €/m²`;
}

export function formatMonths(totalMonths: number): string {
  if (!Number.isFinite(totalMonths)) return "—";
  // Round the total first: rounding only the remainder turns 23.7 months
  // into "1 año y 12 meses".
  const total = Math.max(0, Math.round(totalMonths));
  const years = Math.floor(total / 12);
  const months = total % 12;
  const yearsLabel = years === 1 ? "1 año" : `${years} años`;
  const monthsLabel = months === 1 ? "1 mes" : `${months} meses`;
  if (years === 0) return monthsLabel;
  if (months === 0) return yearsLabel;
  return `${yearsLabel} y ${monthsLabel}`;
}

/** Formats a schedule's yyyy-mm-dd date. Parsed as a local date — `new Date("2026-01-01")` would be UTC midnight, i.e. 31 Dec in the Americas. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  return date.toLocaleDateString("es-ES", { year: "numeric", month: "short", day: "2-digit" });
}

/** Compact axis tick: 1.234 → "1k €". */
export function tickEur(v: number): string {
  if (Math.abs(v) >= 1000) {
    const k = v / 1000;
    // One decimal below 100k so 4.500 doesn't print as "5k" next to "9k".
    return `${(Math.abs(k) < 100 ? Math.round(k * 10) / 10 : Math.round(k)).toString().replace(".", ",")}k €`;
  }
  return `${Math.round(v)} €`;
}
