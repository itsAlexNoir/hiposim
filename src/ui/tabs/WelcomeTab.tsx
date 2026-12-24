import { useAppStore } from "@/store/useAppStore";
import type { TabId } from "@/store/types";
import { ConfirmButton } from "@/ui/components/Button";
import { formatPct } from "@/ui/format";

const PASOS: { id: TabId; paso: string; label: string; description: string }[] = [
  {
    id: "viviendas",
    paso: "1",
    label: "Apunta tus viviendas",
    description: "Precio, metros y barrio. Verás al momento si están caras para su zona.",
  },
  {
    id: "hipoteca",
    paso: "2",
    label: "Configura la hipoteca",
    description: "Fija la cuota que puedes pagar y descubre cuánto te prestan — o al revés.",
  },
  {
    id: "compra",
    paso: "3",
    label: "Calcula los impuestos",
    description: "ITP o IVA+AJD de Castilla y León con tus reducciones, más notaría y registro.",
  },
  {
    id: "panel",
    paso: "4",
    label: "Compara y decide",
    description: "Cuota, TAE, entrada necesaria y si cumples los criterios del banco.",
  },
];

export function WelcomeTab() {
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const resetToDefaults = useAppStore((s) => s.resetToDefaults);
  const euribor = useAppStore((s) => s.hipoteca.euriborActual);
  const nViviendas = useAppStore((s) => s.viviendas.length);

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center gap-10 py-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <img src="/hiposim-mark.svg" width={96} height={96} alt="" className="drop-shadow-lg" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--text)" }}>
            HipoSim
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Simulador de hipotecas y de compra de vivienda en Salamanca, Castilla y León
          </p>
        </div>
      </div>

      <ol className="grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
        {PASOS.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => setActiveTab(d.id)}
              className="group flex h-full w-full flex-col gap-2 rounded-lg border px-4 py-3 text-left transition-colors hover:border-[var(--accent)]"
              style={{ background: "var(--surface)" }}
            >
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold"
                style={{ background: "var(--surface-raised)", color: "var(--accent)" }}
              >
                {d.paso}
              </span>
              <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                {d.label}
                <span aria-hidden className="ml-1 opacity-0 transition-opacity group-hover:opacity-100" style={{ color: "var(--accent)" }}>
                  →
                </span>
              </span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                {d.description}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid w-full grid-cols-1 gap-3 text-left text-xs sm:grid-cols-3" style={{ color: "var(--text-muted)" }}>
        <p>
          <strong style={{ color: "var(--text-secondary)" }}>Ley 5/2019.</strong> Notaría, registro, gestoría y AJD de la
          hipoteca los paga el banco; aquí solo cuentan los gastos que de verdad son tuyos.
        </p>
        <p>
          <strong style={{ color: "var(--text-secondary)" }}>Euríbor {formatPct(euribor)}.</strong> Valor de partida
          editable en la pestaña Hipoteca para hipotecas variables y mixtas.
        </p>
        <p>
          <strong style={{ color: "var(--text-secondary)" }}>Tus datos se quedan aquí.</strong> Todo se guarda solo en
          este ordenador, sin cuentas ni conexión.
        </p>
      </div>

      <div className="flex flex-col items-center gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
        <span>
          {nViviendas} {nViviendas === 1 ? "vivienda guardada" : "viviendas guardadas"} · atajos{" "}
          <kbd className="rounded border px-1">⌘/Ctrl</kbd> + <kbd className="rounded border px-1">1–6</kbd> para cambiar
          de pestaña
        </span>
        <ConfirmButton onConfirm={resetToDefaults} confirmLabel="Se borrarán tus datos — pulsa otra vez">
          Restaurar datos de ejemplo
        </ConfirmButton>
      </div>

      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
        Esto es un simulador, no asesoramiento fiscal ni financiero.
      </p>
    </div>
  );
}
