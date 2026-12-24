import { useState } from "react";
import type { ScheduleRow } from "@/core/schedule";
import { saveTextFile } from "@/platform/native";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { formatDate, formatEUR } from "@/ui/format";
import { scheduleToCsv } from "../viviendas/csv";

const thClass = "sticky top-0 z-10 border-b px-3 py-2 text-right text-xs font-medium first:text-left";
const tdClass = "tabular-nums whitespace-nowrap px-3 py-1.5 text-right first:text-left";

export function AmortizacionTable({ filas }: { filas: ScheduleRow[] }) {
  const [estado, setEstado] = useState<string | null>(null);

  const exportar = async () => {
    const r = await saveTextFile("cuadro-amortizacion-hiposim.csv", scheduleToCsv(filas));
    setEstado(r.status === "saved" ? "Exportado" : r.status === "error" ? `No se pudo exportar: ${r.message}` : null);
    if (r.status === "saved") setTimeout(() => setEstado(null), 2500);
  };

  return (
    <Card
      title="Cuadro de amortización"
      subtitle={`${filas.length} pagos · ↻ marca las revisiones de tipo`}
      action={
        <div className="flex items-center gap-2">
          {estado && (
            <span className="text-xs" style={{ color: "var(--text-muted)" }} role="status">
              {estado}
            </span>
          )}
          <Button onClick={exportar}>Exportar CSV</Button>
        </div>
      }
    >
      <div className="max-h-[480px] overflow-auto rounded-md border">
        <table className="data-table w-full text-xs">
          <thead>
            <tr>
              {["N.º", "Fecha", "Saldo inicial", "Cuota", "Principal", "Interés", "Extra", "Saldo final"].map((h) => (
                <th key={h} className={thClass} style={{ color: "var(--text-muted)" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr
                key={f.n}
                style={{
                  color: "var(--text-secondary)",
                  background: f.esCarencia ? "var(--surface-raised)" : undefined,
                }}
                className="border-b last:border-0"
              >
                <td className={tdClass} style={{ color: "var(--text)" }}>
                  {f.n}
                  {f.esRevision && f.n > 1 && (
                    <span className="ml-1 text-[10px]" style={{ color: "var(--accent)" }} title="Revisión de tipo">
                      ↻
                    </span>
                  )}
                </td>
                <td className={tdClass}>{formatDate(f.fecha)}</td>
                <td className={tdClass}>{formatEUR(f.saldoInicial, 2)}</td>
                <td className={tdClass}>{formatEUR(f.cuota, 2)}</td>
                <td className={tdClass} style={{ color: "var(--series-1)" }}>
                  {formatEUR(f.principal, 2)}
                </td>
                <td className={tdClass} style={{ color: "var(--series-2)" }}>
                  {formatEUR(f.interes, 2)}
                </td>
                <td className={tdClass} style={{ color: f.extra > 0 ? "var(--good)" : "var(--text-muted)" }}>
                  {f.extra > 0 ? formatEUR(f.extra, 2) : "—"}
                </td>
                <td className={tdClass} style={{ color: "var(--text)" }}>
                  {formatEUR(f.saldoFinal, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
