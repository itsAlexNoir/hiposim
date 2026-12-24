/**
 * The only place the UI talks to the native shell. Every function has a
 * plain-browser fallback, so `vite dev` keeps working without Tauri.
 * `@tauri-apps/*` modules are imported lazily so the browser build never
 * loads them.
 */

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

/** Native state persistence (src-tauri/src/persist.rs): debounced, atomic, with a .bak fallback. */
export const nativeState = {
  load: () => invoke<string | null>("load_state"),
  save: (contents: string) => invoke<void>("save_state", { contents }),
  clear: () => invoke<void>("clear_state"),
};

export type SaveResult = { status: "saved"; path?: string } | { status: "cancelled" } | { status: "error"; message: string };

/**
 * Saves a text file. Desktop: native "Save as…" dialog, written from Rust
 * (blob-URL downloads are ignored by the desktop webviews). Browser: a
 * regular download.
 */
export async function saveTextFile(
  defaultName: string,
  contents: string,
  filter: { name: string; extensions: string[] } = { name: "CSV", extensions: ["csv"] },
): Promise<SaveResult> {
  if (isTauriRuntime()) {
    try {
      const path = await invoke<string | null>("export_text_file", {
        defaultName,
        contents,
        filterName: filter.name,
        extensions: filter.extensions,
      });
      return path ? { status: "saved", path } : { status: "cancelled" };
    } catch (err) {
      return { status: "error", message: String(err) };
    }
  }
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  a.click();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { status: "saved" };
}

/** Opens a URL in the user's default browser (a `target=_blank` link does nothing inside the desktop webview). */
export async function openExternal(url: string): Promise<void> {
  if (isTauriRuntime()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
