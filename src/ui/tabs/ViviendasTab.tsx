import { useRef, useState } from "react";
import { SALAMANCA_AREA_METROPOLITANA, SALAMANCA_BARRIOS, SALAMANCA_DATA_AS_OF } from "@/data/salamanca";
import { saveTextFile } from "@/platform/native";
import { useAppStore } from "@/store/useAppStore";
import { useViviendasConBenchmark } from "@/store/selectors";
import { Button, ConfirmButton, EmptyState, Notice } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { NumberInput } from "@/ui/components/Field";
import { formatDate, formatEurPerM2, formatPct } from "@/ui/format";
import { csvToViviendas, viviendasToCsv } from "./viviendas/csv";
import { PriceScatter } from "./viviendas/PriceScatter";

const cellInputClass =
  "tabular-nums w-full min-w-[5.5rem] rounded border border-transparent bg-transparent px-1.5 py-1 text-right text-xs outline-none hover:border-[var(--border-strong)] focus:border-[var(--accent)]";
const cellSelectClass =
  "rounded border border-transparent bg-transparent px-1 py-1 text-xs outline-none hover:border-[var(--border-strong)] focus:border-[var(--accent)]";
const cellStyle = { background: "transparent", color: "var(--text)" };

const NUEVA_VIVIENDA = {
  nombre: "Nueva vivienda",
  precio: 200_000,
  metrosUtiles: 68,
  metrosConstruidos: 80,
  barrioId: null,
  tipoVivienda: "segundaMano" as const,
  municipioRural: false,
};

type Aviso = { tone: "success" | "error" | "info"; text: string } | null;

export function ViviendasTab() {
  const viviendas = useAppStore((s) => s.viviendas);
  const seleccionadaId = useAppStore((s) => s.viviendaSeleccionadaId);
  const selectVivienda = useAppStore((s) => s.selectVivienda);
  const addVivienda = useAppStore((s) => s.addVivienda);
  const updateVivienda = useAppStore((s) => s.updateVivienda);
  const removeVivienda = useAppStore((s) => s.removeVivienda);
  const conBenchmark = useViviendasConBenchmark();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<Aviso>(null);

  const handleExport = async () => {
    const r = await saveTextFile("viviendas-hiposim.csv", viviendasToCsv(viviendas));
    if (r.status === "saved") setAviso({ tone: "success", text: r.path ? `Exportado a ${r.path}` : "CSV exportado." });
    else if (r.status === "error") setAviso({ tone: "error", text: `No se pudo exportar: ${r.message}` });
  };

  const handleImportFile = async (file: File) => {
    const { viviendas: nuevas, omitidas, error } = csvToViviendas(await file.text());
    if (error) {
      setAviso({ tone: "error", text: error });
      return;
    }
    for (const v of nuevas) addVivienda(v);
    const partes = [`${nuevas.length} ${nuevas.length === 1 ? "vivienda importada" : "viviendas importadas"}`];
    if (omitidas.length > 0) {
      partes.push(
        `${omitidas.length} ${omitidas.length === 1 ? "fila omitida" : "filas omitidas"} por precio o superficie inválidos (línea ${omitidas.join(", ")})`,
      );
    }
    setAviso({ tone: omitidas.length > 0 ? "info" : "success", text: partes.join(" · ") + "." });
  };

  const actions = (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => addVivienda(NUEVA_VIVIENDA)}>
        + Añadir vivienda
      </Button>
      <Button onClick={() => fileInputRef.current?.click()}>Importar CSV</Button>
      <Button onClick={handleExport} disabled={viviendas.length === 0}>
        Exportar CSV
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card
        title="Viviendas candidatas"
        subtitle={`${viviendas.length} ${viviendas.length === 1 ? "vivienda" : "viviendas"} · edita las celdas directamente · la marcada es la vivienda activa`}
        action={actions}
      >
        {aviso && (
          <div className="mb-3">
            <Notice tone={aviso.tone}>{aviso.text}</Notice>
          </div>
        )}
        {viviendas.length === 0 ? (
          <EmptyState title="No hay viviendas todavía">
            Añade una con el botón de arriba o importa un CSV. Con precio, superficie y barrio verás si está cara para su
            zona.
          </EmptyState>
        ) : (
          <div className="overflow-auto rounded-md border">
            <table className="data-table w-full text-xs">
              <thead>
                <tr>
                  {[
                    ["", "w-8"],
                    ["Nombre", "text-left"],
                    ["Precio (€)", "text-right"],
                    ["m² útiles", "text-right"],
                    ["m² construidos", "text-right"],
                    ["€/m²", "text-right"],
                    ["Barrio", "text-left"],
                    ["vs. barrio", "text-right"],
                    ["Tipo", "text-left"],
                    ["Rural", "text-center"],
                    ["", ""],
                  ].map(([h, cls], i) => (
                    <th key={i} className={`border-b px-2 py-2 font-medium ${cls}`} style={{ color: "var(--text-muted)" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {conBenchmark.map(({ vivienda: v, benchmark }) => (
                  <tr
                    key={v.id}
                    className="border-b last:border-0"
                    style={{ background: v.id === seleccionadaId ? "var(--surface-raised)" : undefined }}
                  >
                    <td className="px-2 py-1 text-center">
                      <input
                        type="radio"
                        name="vivienda-activa"
                        checked={v.id === seleccionadaId}
                        onChange={() => selectVivienda(v.id)}
                        className="accent-[var(--accent)]"
                        aria-label={`Usar ${v.nombre} como vivienda activa`}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <input
                        aria-label="Nombre"
                        className="w-44 rounded border border-transparent bg-transparent px-1.5 py-1 text-xs outline-none hover:border-[var(--border-strong)] focus:border-[var(--accent)]"
                        style={{ color: "var(--text)" }}
                        value={v.nombre}
                        onChange={(e) => updateVivienda(v.id, { nombre: e.target.value })}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <NumberInput
                        ariaLabel="Precio"
                        className={cellInputClass}
                        style={cellStyle}
                        value={v.precio}
                        step={1000}
                        min={1}
                        onChange={(n) => updateVivienda(v.id, { precio: n })}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <NumberInput
                        ariaLabel="Metros útiles"
                        className={cellInputClass}
                        style={cellStyle}
                        value={v.metrosUtiles}
                        min={1}
                        onChange={(n) => updateVivienda(v.id, { metrosUtiles: n })}
                      />
                    </td>
                    <td className="px-1 py-1">
                      <NumberInput
                        ariaLabel="Metros construidos"
                        className={cellInputClass}
                        style={cellStyle}
                        value={v.metrosConstruidos}
                        min={1}
                        onChange={(n) => updateVivienda(v.id, { metrosConstruidos: n })}
                      />
                    </td>
                    <td className="tabular-nums px-2 py-1 text-right" style={{ color: "var(--text-secondary)" }}>
                      {formatEurPerM2(benchmark.precioM2)}
                    </td>
                    <td className="px-1 py-1">
                      <select
                        aria-label="Barrio"
                        className={cellSelectClass}
                        style={{ color: v.barrioId ? "var(--text)" : "var(--text-muted)" }}
                        value={v.barrioId ?? ""}
                        onChange={(e) => updateVivienda(v.id, { barrioId: e.target.value || null })}
                      >
                        <option value="">Sin barrio</option>
                        <optgroup label="Salamanca capital">
                          {SALAMANCA_BARRIOS.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.nombre}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Área metropolitana">
                          {SALAMANCA_AREA_METROPOLITANA.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.nombre}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </td>
                    <td
                      className="tabular-nums px-2 py-1 text-right"
                      style={{
                        color:
                          benchmark.diferenciaPct === null
                            ? "var(--text-muted)"
                            : benchmark.diferenciaPct > 0
                              ? "var(--serious)"
                              : "var(--good)",
                      }}
                      title={benchmark.precioM2Barrio ? `Referencia del barrio: ${formatEurPerM2(benchmark.precioM2Barrio)}` : undefined}
                    >
                      {benchmark.diferenciaPct === null
                        ? "—"
                        : `${benchmark.diferenciaPct > 0 ? "▲ +" : "▼ "}${formatPct(benchmark.diferenciaPct, 1)}`}
                    </td>
                    <td className="px-1 py-1">
                      <select
                        aria-label="Tipo de vivienda"
                        className={cellSelectClass}
                        style={{ color: "var(--text)" }}
                        value={v.tipoVivienda}
                        onChange={(e) => updateVivienda(v.id, { tipoVivienda: e.target.value as typeof v.tipoVivienda })}
                      >
                        <option value="segundaMano">2ª mano</option>
                        <option value="obraNueva">Obra nueva</option>
                      </select>
                    </td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        aria-label="Municipio rural"
                        checked={v.municipioRural}
                        onChange={(e) => updateVivienda(v.id, { municipioRural: e.target.checked })}
                        className="accent-[var(--accent)]"
                      />
                    </td>
                    <td className="px-1 py-1 text-right">
                      <ConfirmButton onConfirm={() => removeVivienda(v.id)} confirmLabel="¿Eliminar?" title={`Eliminar ${v.nombre}`}>
                        Eliminar
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {viviendas.length > 0 && (
        <Card
          title="Precio frente a superficie"
          subtitle={`Cada punto es una vivienda; las rectas punteadas marcan el €/m² de referencia de su barrio (idealista, ${formatDate(SALAMANCA_DATA_AS_OF)}). Un punto por encima de su recta está caro para la zona.`}
        >
          <PriceScatter viviendas={viviendas} activaId={seleccionadaId} />
        </Card>
      )}
    </div>
  );
}
