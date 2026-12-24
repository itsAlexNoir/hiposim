import { useEffect, useRef } from "react";
import { useAppStore, useHasHydrated } from "@/store/useAppStore";
import { ErrorBoundary } from "@/ui/components/ErrorBoundary";
import { Nav } from "@/ui/components/Nav";
import { ViviendaSwitcher } from "@/ui/components/ViviendaSwitcher";
import { WelcomeTab } from "@/ui/tabs/WelcomeTab";
import { PanelTab } from "@/ui/tabs/PanelTab";
import { ViviendasTab } from "@/ui/tabs/ViviendasTab";
import { CompraTab } from "@/ui/tabs/CompraTab";
import { HipotecaTab } from "@/ui/tabs/HipotecaTab";
import { EscenariosTab } from "@/ui/tabs/EscenariosTab";

function TabContent() {
  const activeTab = useAppStore((s) => s.activeTab);
  switch (activeTab) {
    case "inicio":
      return <WelcomeTab />;
    case "panel":
      return <PanelTab />;
    case "viviendas":
      return <ViviendasTab />;
    case "compra":
      return <CompraTab />;
    case "hipoteca":
      return <HipotecaTab />;
    case "escenarios":
      return <EscenariosTab />;
    default:
      return <WelcomeTab />;
  }
}

function App() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  // Persisted state loads asynchronously on desktop; rendering before it
  // arrives would flash the seed data and then swap it out.
  const hydrated = useHasHydrated();
  const mainRef = useRef<HTMLElement>(null);
  // Each tab starts at the top instead of inheriting the previous tab's scroll offset.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  return (
    <div className="flex h-full flex-col" style={{ background: "var(--page)" }}>
      <header
        className="flex items-center gap-4 border-b px-4 py-2"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("inicio")}
          className="flex shrink-0 items-center gap-2 rounded-md pr-1"
          title="Inicio"
        >
          <img src="/hiposim-mark.svg" alt="" width={28} height={28} />
          <span className="text-sm font-bold tracking-tight" style={{ color: "var(--text)" }}>
            HipoSim
          </span>
        </button>
        <nav className="min-w-0 flex-1 overflow-x-auto">
          <Nav />
        </nav>
        <ViviendaSwitcher />
      </header>
      <main ref={mainRef} id="tabpanel" role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="flex-1 overflow-auto">
        <div className="mx-auto max-w-[1600px] p-4 lg:p-6">
          {hydrated ? (
            // resetKey=activeTab: switching tabs recovers from a caught error without a full reload.
            <ErrorBoundary resetKey={activeTab}>
              <TabContent />
            </ErrorBoundary>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm" style={{ color: "var(--text-muted)" }}>
              Cargando tus datos…
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
