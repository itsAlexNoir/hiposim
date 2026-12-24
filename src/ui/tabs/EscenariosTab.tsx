import { useAppStore } from "@/store/useAppStore";
import { FECHA_INICIO_APP, useSolveResult } from "@/store/selectors";
import { Button, EmptyState } from "@/ui/components/Button";
import { AffordabilityPanel } from "./escenarios/AffordabilityPanel";
import { RentBuyPanel } from "./escenarios/RentBuyPanel";
import { SensitivityHeatmap } from "./escenarios/SensitivityHeatmap";
import { TasaComparisonTable } from "./escenarios/TasaComparisonTable";

export function EscenariosTab() {
  const hipoteca = useAppStore((s) => s.hipoteca);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const solveResult = useSolveResult();

  if (!solveResult.ok) {
    return (
      <EmptyState
        title="La hipoteca tiene datos que no cuadran"
        action={
          <Button variant="primary" onClick={() => setActiveTab("hipoteca")}>
            Revisar la hipoteca
          </Button>
        }
      >
        {solveResult.error}
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TasaComparisonTable
        capital={solveResult.capital}
        plazoMeses={solveResult.plazoMeses}
        fechaInicio={FECHA_INICIO_APP}
        tipoFijoAnual={solveResult.tipoAnual}
        hipoteca={hipoteca}
      />
      <RentBuyPanel />
      <AffordabilityPanel />
      <SensitivityHeatmap capital={solveResult.capital} plazoAnios={solveResult.plazoAnios} tipoAnual={solveResult.tipoAnual} />
    </div>
  );
}
