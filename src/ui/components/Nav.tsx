import { useEffect, useRef, type KeyboardEvent } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { TabId } from "@/store/types";

export const TABS: { id: TabId; label: string }[] = [
  { id: "inicio", label: "Inicio" },
  { id: "panel", label: "Panel" },
  { id: "viviendas", label: "Viviendas" },
  { id: "compra", label: "Compra" },
  { id: "hipoteca", label: "Hipoteca" },
  { id: "escenarios", label: "Escenarios" },
];

const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);

/** WAI-ARIA tabs: ←/→/Home/End move between tabs; ⌘/Ctrl+1…6 jump from anywhere. */
export function Nav() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(isMac ? e.metaKey : e.ctrlKey) || e.altKey || e.shiftKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) {
        e.preventDefault();
        setActiveTab(TABS[n - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setActiveTab]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.id === activeTab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActiveTab(TABS[next].id);
    refs.current[TABS[next].id]?.focus();
  };

  return (
    <div role="tablist" aria-label="Secciones" className="flex gap-0.5" onKeyDown={onKeyDown}>
      {TABS.map((tab, i) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            aria-controls="tabpanel"
            tabIndex={active ? 0 : -1}
            title={`${tab.label} (${isMac ? "⌘" : "Ctrl+"}${i + 1})`}
            onClick={() => setActiveTab(tab.id)}
            className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-[var(--surface-raised)]"
            style={{
              color: active ? "var(--text)" : "var(--text-muted)",
              background: active ? "var(--surface-raised)" : undefined,
              boxShadow: active ? "inset 0 -2px 0 var(--accent)" : undefined,
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
