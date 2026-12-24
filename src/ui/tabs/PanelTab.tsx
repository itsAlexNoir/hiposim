import { useMemo } from "react";
import { periodicRate, pmt } from "@/core/finance";
import { calcularCostesCompra } from "@/core/spain/costs";
import { evaluarAsequibilidad } from "@/core/spain/limits";
import { useAppStore } from "@/store/useAppStore";
import {
  benchmarkVivienda,
  tipoAnualEfectivo,
  useAsequibilidad,
  useCosteTotalPropiedad,
  useResumenCompra,
  useSchedule,
  useSolveResult,
  useTae,
  useViviendaActiva,
} from "@/store/selectors";
import { Button, EmptyState, Notice } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { StatTile } from "@/ui/components/StatTile";
import { formatEUR, formatMonths, formatPct } from "@/ui/format";

const HORIZONTE_TCO = 10;

export function PanelTab() {
  const vivienda = useViviendaActiva();
  const viviendas = useAppStore((s) => s.viviendas);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const solveResult = useSolveResult();
  const schedule = useSchedule();
  const tae = useTae();
  const resumenCompra = useResumenCompra();
  const asequibilidad = useAsequibilidad();
  const tco = useCosteTotalPropiedad(HORIZONTE_TCO);

  if (viviendas.length === 0) {
    return (
      <EmptyState
        title="Aún no hay viviendas que analizar"
        action={
          <Button variant="primary" onClick={() => setActiveTab("viviendas")}>
            Añadir una vivienda
          </Button>
        }
      >
        El panel resume la vivienda activa frente a tu hipoteca: cuota, TAE, entrada necesaria y si cumples los criterios
        habituales de los bancos.
      </EmptyState>
    );
  }

  // Positive = net cost; negative = appreciation outran every cost.
  const gananciaNeta = tco !== null && tco.costeRealNeto < 0;

  return (
    <div className="flex flex-col gap-4">
      {!solveResult.ok && (
        <Notice tone="error">
          La hipoteca tiene datos que no cuadran: {solveResult.error}{" "}
          <button type="button" className="underline" onClick={() => setActiveTab("hipoteca")}>
            Revisar en Hipoteca
          </button>
        </Notice>
      )}

      {solveResult.ok && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatTile label="Cuota mensual" value={formatEUR(solveResult.cuota, 2)} emphasis sublabel={`${formatEUR(solveResult.capital)} a ${formatMonths(solveResult.plazoMesesExacto)}`} />
          <StatTile
            label="TAE"
            value={tae?.ok ? formatPct(tae.tae) : "—"}
            sublabel={`TIN ${formatPct(solveResult.tipoAnual)}`}
            title="TAE: coste anual real del préstamo, calculado a partir del TIN más comisión de apertura, tasación y bonificaciones. Siempre es ≥ TIN — es la cifra correcta para comparar ofertas."
          />
          <StatTile
            label="Coste total hipoteca"
            value={formatEUR(schedule?.ok ? schedule.costeTotal : solveResult.costeTotal)}
            sublabel="capital + intereses"
          />
          <StatTile
            label="Intereses totales"
            value={formatEUR(schedule?.ok ? schedule.interesesTotal : solveResult.interesesTotal)}
          />
          <StatTile
            label="Entrada + costes"
            value={asequibilidad ? formatEUR(asequibilidad.entradaNecesaria) : "—"}
            sublabel="ahorros que necesitas"
            title="Lo que el banco no financia (precio − préstamo máximo por LTV) más impuestos, notaría, registro, gestoría y tasación."
          />
          <StatTile
            label={gananciaNeta ? `Ganancia neta a ${HORIZONTE_TCO} años` : `Coste real a ${HORIZONTE_TCO} años`}
            value={tco ? formatEUR(Math.abs(tco.costeRealNeto)) : "—"}
            status={tco ? (gananciaNeta ? "good" : "neutral") : "neutral"}
            sublabel={gananciaNeta ? "la revalorización supera los costes" : "intereses + impuestos + gastos − revalorización"}
            title="Todo lo desembolsado (entrada, impuestos y gastos, intereses, seguro de hogar) menos el patrimonio que tendrías (valor estimado de la vivienda − deuda pendiente). La revalorización anual se edita en Escenarios."
          />
        </div>
      )}

      {vivienda && resumenCompra && asequibilidad && (
        <Card
          title={vivienda.nombre}
          subtitle="Vivienda activa — cámbiala arriba a la derecha o pulsando una fila de la tabla"
          action={
            <Button variant="ghost" onClick={() => setActiveTab("compra")}>
              Ver desglose →
            </Button>
          }
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Precio" value={formatEUR(vivienda.precio)} />
            <StatTile label="Total desembolso" value={formatEUR(resumenCompra.totalDesembolso)} sublabel="precio + impuestos + gastos" />
            <StatTile
              label="Financiación (LTV)"
              value={asequibilidad.cumpleLtv ? "Dentro del límite" : "Por encima"}
              status={asequibilidad.cumpleLtv ? "good" : "critical"}
              sublabel={`préstamo máx. ${formatEUR(asequibilidad.prestamoMaximo)}`}
              title="LTV: porcentaje del precio que el banco suele financiar (80% por defecto, editable en Escenarios)."
            />
            <StatTile
              label="Esfuerzo (DTI)"
              value={asequibilidad.cumpleDti ? "Asumible" : "Excesivo"}
              status={asequibilidad.cumpleDti ? "good" : "critical"}
              sublabel={
                asequibilidad.margenCuota >= 0
                  ? `te sobran ${formatEUR(asequibilidad.margenCuota)}/mes`
                  : `te pasas en ${formatEUR(-asequibilidad.margenCuota)}/mes`
              }
              title="DTI: porcentaje de tus ingresos netos que se va en deudas. Los bancos suelen exigir que no pase del 35% (editable en Escenarios)."
            />
          </div>
        </Card>
      )}

      <ComparativaViviendas />
    </div>
  );
}

function ComparativaViviendas() {
  const viviendas = useAppStore((s) => s.viviendas);
  const viviendaSeleccionadaId = useAppStore((s) => s.viviendaSeleccionadaId);
  const selectVivienda = useAppStore((s) => s.selectVivienda);
  const hipoteca = useAppStore((s) => s.hipoteca);
  const condicionesComprador = useAppStore((s) => s.condicionesComprador);
  const otrosCostes = useAppStore((s) => s.otrosCostes);
  const perfilFinanciero = useAppStore((s) => s.perfilFinanciero);

  const filas = useMemo(
    () =>
      viviendas.map((v) => {
        const benchmark = benchmarkVivienda(v);
        const capitalHipotetico = v.precio * perfilFinanciero.ltvMaximoPct;
        // pmt() throws for a non-positive term; degrade to "—" instead of crashing the render.
        const cuotaHipotetica =
          hipoteca.plazoAniosInput > 0
            ? pmt(periodicRate(tipoAnualEfectivo(hipoteca), 12), hipoteca.plazoAniosInput * 12, capitalHipotetico)
            : NaN;
        const resumen = calcularCostesCompra(
          v.tipoVivienda,
          { precio: v.precio, valorReferencia: v.valorReferencia },
          { ...condicionesComprador, municipioRural: v.municipioRural },
          otrosCostes,
        );
        const verdict = evaluarAsequibilidad({
          precio: v.precio,
          costesCompra: resumen.totalImpuestos + resumen.totalOtrosCostes,
          capitalPrestamo: capitalHipotetico,
          cuotaPropuesta: cuotaHipotetica,
          ingresosNetosMensuales: perfilFinanciero.ingresosNetosMensuales,
          deudaExistenteMensual: perfilFinanciero.deudaExistenteMensual,
          ltvMaximoPct: perfilFinanciero.ltvMaximoPct,
          dtiMaximoPct: perfilFinanciero.dtiMaximoPct,
        });
        return { v, benchmark, cuotaHipotetica, resumen, verdict };
      }),
    [viviendas, hipoteca, condicionesComprador, otrosCostes, perfilFinanciero],
  );

  const headers = ["", "Vivienda", "Precio", "€/m²", "vs. barrio", "Cuota estimada", "Entrada + costes", "Total desembolso", "Esfuerzo"];

  return (
    <Card
      title="Comparativa de viviendas"
      subtitle={`Todas a ${formatPct(perfilFinanciero.ltvMaximoPct, 0)} de financiación, ${hipoteca.plazoAniosInput} años y ${formatPct(tipoAnualEfectivo(hipoteca))} TIN — para comparar en igualdad de condiciones`}
    >
      <div className="overflow-auto rounded-md border">
        <table className="data-table w-full text-xs">
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th
                  key={i}
                  className={`border-b px-3 py-2 font-medium ${i >= 2 ? "text-right" : "text-left"}`}
                  style={{ color: "var(--text-muted)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(({ v, benchmark, cuotaHipotetica, resumen, verdict }) => {
              const activa = v.id === viviendaSeleccionadaId;
              return (
                <tr
                  key={v.id}
                  className="cursor-pointer border-b last:border-0"
                  style={{ background: activa ? "var(--surface-raised)" : undefined }}
                  onClick={() => selectVivienda(v.id)}
                >
                  <td className="w-8 px-3 py-2 text-center">
                    <input
                      type="radio"
                      name="vivienda-activa-panel"
                      checked={activa}
                      onChange={() => selectVivienda(v.id)}
                      aria-label={`Usar ${v.nombre} como vivienda activa`}
                      className="accent-[var(--accent)]"
                    />
                  </td>
                  <td className="px-3 py-2 font-medium" style={{ color: "var(--text)" }}>
                    {v.nombre}
                  </td>
                  <td className="tabular-nums px-3 py-2 text-right">{formatEUR(v.precio)}</td>
                  <td className="tabular-nums px-3 py-2 text-right">{formatEUR(benchmark.precioM2)}</td>
                  <td
                    className="tabular-nums px-3 py-2 text-right"
                    style={{
                      color:
                        benchmark.diferenciaPct === null
                          ? "var(--text-muted)"
                          : benchmark.diferenciaPct > 0
                            ? "var(--serious)"
                            : "var(--good)",
                    }}
                    title={benchmark.precioM2Barrio ? `Referencia del barrio: ${formatEUR(benchmark.precioM2Barrio)}/m²` : "Sin barrio asignado"}
                  >
                    {benchmark.diferenciaPct === null
                      ? "—"
                      : `${benchmark.diferenciaPct > 0 ? "▲ +" : "▼ "}${formatPct(benchmark.diferenciaPct, 1)}`}
                  </td>
                  <td className="tabular-nums px-3 py-2 text-right">{formatEUR(cuotaHipotetica, 2)}</td>
                  <td className="tabular-nums px-3 py-2 text-right">{formatEUR(verdict.entradaNecesaria)}</td>
                  <td className="tabular-nums px-3 py-2 text-right">{formatEUR(resumen.totalDesembolso)}</td>
                  <td className="px-3 py-2 text-right" style={{ color: verdict.cumpleDti ? "var(--good)" : "var(--critical)" }}>
                    {verdict.cumpleDti ? "✓ Asumible" : "✕ Excesivo"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
