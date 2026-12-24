import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PartidaCoste } from "@/core/spain/costs";
import { formatEUR, tickEur } from "@/ui/format";

const COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
  "var(--series-7)",
];


function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const p = payload.find((p: any) => p.dataKey === "importe");
  if (!p) return null;
  return (
    <div
      className="rounded border px-3 py-2 text-xs shadow-lg"
      style={{ background: "var(--surface-raised)", borderColor: "var(--border-strong)", color: "var(--text)" }}
    >
      <div style={{ color: "var(--text-secondary)" }}>{p.payload.concepto}</div>
      <div className="tabular-nums font-medium">{formatEUR(p.payload.importe, 2)}</div>
    </div>
  );
}

/**
 * A waterfall of what you pay *on top of* the price, built from a stacked
 * bar chart (an invisible "base" bar carries each segment's running total).
 * The price itself is left out: at ~€200k it flattened every cost into an
 * invisible sliver on the same axis. It's stated in the tiles above instead.
 */
export function CostWaterfall({ partidas }: { partidas: PartidaCoste[] }) {
  const gastos = partidas.filter((p) => p.concepto !== "Precio vivienda");
  let acumulado = 0;
  const data = gastos.map((p, i) => {
    const base = acumulado;
    acumulado += p.importe;
    // "ITP (Tipo general (8%))" → axis label "ITP"; full text stays in the tooltip.
    const corto = p.concepto.replace(/\s*\(.*$/, "");
    return { concepto: p.concepto, corto, base, importe: p.importe, color: COLORS[(i + 1) % COLORS.length] };
  });
  data.push({ concepto: "Total gastos sobre el precio", corto: "Total", base: 0, importe: acumulado, color: "var(--text-muted)" });

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="corto"
          tick={{ fill: "var(--text-muted)", fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: "var(--border-strong)" }}
          interval={0}
        />
        <YAxis
          tickFormatter={tickEur}
          tick={{ fill: "var(--text-muted)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={56}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--surface-raised)" }} />
        <Bar dataKey="base" stackId="w" fill="transparent" />
        <Bar dataKey="importe" stackId="w" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} />
          ))}
          <LabelList
            dataKey="importe"
            position="top"
            formatter={(v: unknown) => formatEUR(Number(v), 0)}
            style={{ fill: "var(--text-secondary)", fontSize: 10 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
