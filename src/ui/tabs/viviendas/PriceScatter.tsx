import { CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { SALAMANCA_ZONAS } from "@/data/salamanca";
import type { ViviendaCandidata } from "@/store/types";
import { formatEUR, formatEurPerM2, formatM2, tickEur } from "@/ui/format";

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

interface Punto {
  id: string;
  nombre: string;
  x: number;
  y: number;
  metrosUtiles: number;
  precioM2: number;
  barrioNombre: string | null;
  diferenciaPct: number | null;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: Punto }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div
      className="rounded-md border px-3 py-2 text-xs shadow-lg"
      style={{ background: "var(--surface-raised)", borderColor: "var(--border-strong)", color: "var(--text)" }}
    >
      <div className="font-medium">{d.nombre}</div>
      <div className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
        {formatEUR(d.y)} · {formatM2(d.x)} construidos ({formatM2(d.metrosUtiles)} útiles) · {formatEurPerM2(d.precioM2)}
      </div>
      {d.barrioNombre && (
        <div style={{ color: "var(--text-muted)" }}>
          {d.barrioNombre}
          {d.diferenciaPct !== null && (
            <span style={{ color: d.diferenciaPct > 0 ? "var(--serious)" : "var(--good)" }}>
              {" "}
              ({d.diferenciaPct > 0 ? "+" : ""}
              {(d.diferenciaPct * 100).toFixed(1).replace(".", ",")} % vs. barrio)
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Price vs. built area. Each barrio's reference €/m² is a ray from the
 * origin (price = m² × €/m²), so "above its line" reads directly as
 * "expensive for its zone".
 *
 * This used to draw an OLS regression through the candidates. With the
 * typical handful of points that line is noise — the seeded three flats
 * gave a *negative* slope ("bigger flats are cheaper") extrapolated to a
 * €420k intercept at 0 m². The median €/m² of your own candidates is a
 * robust, honest replacement and is drawn the same way as the barrio rays.
 */
export function PriceScatter({ viviendas, activaId }: { viviendas: ViviendaCandidata[]; activaId: string | null }) {
  const data: Punto[] = viviendas
    .filter((v) => v.metrosConstruidos > 0 && v.precio > 0)
    .map((v) => {
      const barrio = v.barrioId ? SALAMANCA_ZONAS.find((b) => b.id === v.barrioId) : undefined;
      const precioM2 = v.precio / v.metrosConstruidos;
      return {
        id: v.id,
        nombre: v.nombre,
        x: v.metrosConstruidos,
        y: v.precio,
        metrosUtiles: v.metrosUtiles,
        precioM2,
        barrioNombre: barrio?.nombre ?? null,
        diferenciaPct: barrio ? (precioM2 - barrio.precioVentaM2) / barrio.precioVentaM2 : null,
      };
    });

  const activa = data.filter((d) => d.id === activaId);
  const otras = data.filter((d) => d.id !== activaId);

  const maxM2 = Math.max(...data.map((d) => d.x), 50) * 1.15;
  const medianaM2 = data.length >= 2 ? median(data.map((d) => d.precioM2)) : null;

  const barriosPresentes = [...new Set(viviendas.map((v) => v.barrioId).filter(Boolean))]
    .map((id) => SALAMANCA_ZONAS.find((b) => b.id === id))
    .filter((b): b is (typeof SALAMANCA_ZONAS)[number] => Boolean(b));

  const maxY = Math.max(
    ...data.map((d) => d.y),
    ...barriosPresentes.map((b) => b.precioVentaM2 * maxM2),
    medianaM2 ? medianaM2 * maxM2 : 0,
  );

  return (
    <ResponsiveContainer width="100%" height={380}>
      <ScatterChart margin={{ top: 8, right: 24, left: 0, bottom: 24 }}>
        <CartesianGrid stroke="var(--border)" />
        <XAxis
          type="number"
          dataKey="x"
          name="Superficie construida"
          domain={[0, Math.ceil(maxM2 / 10) * 10]}
          tickFormatter={(v) => `${Math.round(v)} m²`}
          tick={{ fill: "var(--text-muted)", fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: "var(--border-strong)" }}
          label={{ value: "m² construidos", position: "insideBottom", offset: -14, fill: "var(--text-muted)", fontSize: 11 }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Precio"
          domain={[0, Math.ceil((maxY * 1.05) / 50_000) * 50_000]}
          tickFormatter={tickEur}
          tick={{ fill: "var(--text-muted)", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={60}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3", stroke: "var(--border-strong)" }} />
        <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)" }} />

        {barriosPresentes.map((b) => (
          <ReferenceLine
            key={b.id}
            stroke="var(--text-muted)"
            strokeDasharray="2 3"
            segment={[
              { x: 0, y: 0 },
              { x: maxM2, y: maxM2 * b.precioVentaM2 },
            ]}
            label={{ value: `${b.nombre} · ${formatEurPerM2(b.precioVentaM2)}`, position: "insideTopRight", fill: "var(--text-muted)", fontSize: 10 }}
          />
        ))}

        {medianaM2 !== null && (
          <ReferenceLine
            stroke="var(--series-4)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            segment={[
              { x: 0, y: 0 },
              { x: maxM2, y: maxM2 * medianaM2 },
            ]}
            label={{
              value: `Mediana de tus viviendas · ${formatEurPerM2(medianaM2)}`,
              position: "insideBottomRight",
              fill: "var(--series-4)",
              fontSize: 10,
            }}
          />
        )}

        <Scatter name="Viviendas" data={otras} fill="var(--series-1)" isAnimationActive={false} />
        <Scatter
          name="Vivienda activa"
          data={activa}
          fill="var(--series-1)"
          stroke="#ffffff"
          strokeWidth={2}
          shape="diamond"
          legendType="diamond"
          isAnimationActive={false}
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
