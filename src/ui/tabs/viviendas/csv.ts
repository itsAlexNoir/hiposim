/**
 * CSV import/export.
 *
 * Export targets Spanish Excel/Numbers out of the box: UTF-8 BOM (otherwise
 * Excel mangles "Garrido – Ático"), `;` as separator and decimal commas
 * (Excel's es-ES defaults — a comma-separated file opens as one column).
 *
 * Import is lenient: BOM or not, `;` / `,` / tab separators (auto-detected),
 * quoted fields with embedded separators or newlines, and numbers written
 * as "200000", "200.000" or "1.250,50".
 */
import type { ScheduleRow } from "@/core/schedule";
import type { TipoVivienda, ViviendaCandidata } from "@/store/types";
import { parseNumberEs } from "@/ui/parse";

const BOM = "\uFEFF";
const SEP = ";";

const COLUMNS = [
  "nombre",
  "precio",
  "metrosUtiles",
  "metrosConstruidos",
  "barrioId",
  "tipoVivienda",
  "municipioRural",
  "valorReferencia",
] as const;

function csvEscape(v: string, sep: string): string {
  if (v.includes(sep) || /["\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function num(v: number, decimals = 2): string {
  if (!Number.isFinite(v)) return "";
  return (Math.round(v * 10 ** decimals) / 10 ** decimals).toString().replace(".", ",");
}

function toCsv(header: readonly string[], rows: string[][]): string {
  return BOM + [header, ...rows].map((r) => r.map((c) => csvEscape(c, SEP)).join(SEP)).join("\r\n") + "\r\n";
}

export function viviendasToCsv(viviendas: ViviendaCandidata[]): string {
  return toCsv(
    COLUMNS,
    viviendas.map((v) => [
      v.nombre,
      num(v.precio),
      num(v.metrosUtiles),
      num(v.metrosConstruidos),
      v.barrioId ?? "",
      v.tipoVivienda,
      String(v.municipioRural),
      v.valorReferencia !== undefined ? num(v.valorReferencia) : "",
    ]),
  );
}

export function scheduleToCsv(filas: ScheduleRow[]): string {
  return toCsv(
    ["n", "fecha", "saldoInicial", "tipoAnual", "cuota", "principal", "interes", "extra", "saldoFinal"],
    filas.map((f) => [
      String(f.n),
      f.fecha,
      num(f.saldoInicial),
      num(f.tipoAnualVigente * 100, 4),
      num(f.cuota),
      num(f.principal),
      num(f.interes),
      num(f.extra),
      num(f.saldoFinal),
    ]),
  );
}

/** Picks the separator that occurs most often (outside quotes) in the header line. */
function detectSeparator(headerLine: string): string {
  const counts = { ";": 0, ",": 0, "\t": 0 } as Record<string, number>;
  let inQuotes = false;
  for (const c of headerLine) {
    if (c === '"') inQuotes = !inQuotes;
    else if (!inQuotes && c in counts) counts[c]++;
  }
  const [best, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return n > 0 ? best : ",";
}

/** RFC-4180-ish parser: quoted fields may contain the separator, doubled quotes and newlines. */
export function parseCsv(text: string): string[][] {
  const src = text.startsWith(BOM) ? text.slice(1) : text;
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = detectSeparator(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === sep) {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += c;
  }
  if (cur !== "" || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export interface ImportResult {
  viviendas: Omit<ViviendaCandidata, "id">[];
  /** 1-based line numbers of data rows skipped for a missing/invalid precio or superficie. */
  omitidas: number[];
  /** Set when the file doesn't look like a HipoSim export at all. */
  error?: string;
}

export function csvToViviendas(text: string): ImportResult {
  const rows = parseCsv(text);
  if (rows.length === 0) return { viviendas: [], omitidas: [], error: "El archivo está vacío." };
  const header = rows[0].map((h) => h.trim());
  const idx = (name: string) => header.indexOf(name);
  if (idx("precio") < 0 || idx("metrosConstruidos") < 0) {
    return {
      viviendas: [],
      omitidas: [],
      error: "No se reconocen las columnas. Exporta primero un CSV desde HipoSim y úsalo como plantilla.",
    };
  }
  const col = (r: string[], name: string) => (idx(name) >= 0 ? (r[idx(name)] ?? "").trim() : "");

  const viviendas: Omit<ViviendaCandidata, "id">[] = [];
  const omitidas: number[] = [];
  rows.slice(1).forEach((r, i) => {
    const precio = parseNumberEs(col(r, "precio"));
    const metrosConstruidos = parseNumberEs(col(r, "metrosConstruidos"));
    const utilesRaw = parseNumberEs(col(r, "metrosUtiles"));
    if (!(precio > 0) || !(metrosConstruidos > 0)) {
      omitidas.push(i + 2);
      return;
    }
    const valorReferencia = parseNumberEs(col(r, "valorReferencia"));
    viviendas.push({
      nombre: col(r, "nombre") || "Sin nombre",
      precio,
      // Older/hand-made files may lack útiles: estimate at the usual ~85%.
      metrosUtiles: utilesRaw > 0 ? utilesRaw : Math.round(metrosConstruidos * 0.85),
      metrosConstruidos,
      barrioId: col(r, "barrioId") || null,
      tipoVivienda: (col(r, "tipoVivienda") === "obraNueva" ? "obraNueva" : "segundaMano") as TipoVivienda,
      municipioRural: /^(true|s[ií]|1)$/i.test(col(r, "municipioRural")),
      valorReferencia: valorReferencia > 0 ? valorReferencia : undefined,
    });
  });
  return { viviendas, omitidas };
}
