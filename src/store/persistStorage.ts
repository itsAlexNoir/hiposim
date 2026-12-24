/**
 * Storage backend for Zustand's `persist` middleware.
 *
 * Desktop (Tauri): delegates to the Rust persister (src-tauri/src/persist.rs),
 * which debounces the per-keystroke writes, writes atomically
 * (temp file + rename) and keeps a `.bak` of the last good state. The
 * webview itself has no filesystem permission at all.
 *
 * Browser (`vite dev`): localStorage.
 */
import type { StateStorage } from "zustand/middleware";
import { isTauriRuntime, nativeState } from "@/platform/native";

const browserStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

const tauriStorage: StateStorage = {
  getItem: async () => {
    try {
      return await nativeState.load();
    } catch {
      return null;
    }
  },
  setItem: async (_name, value) => {
    await nativeState.save(value);
  },
  removeItem: async () => {
    await nativeState.clear();
  },
};

export const persistStorage: StateStorage = isTauriRuntime() ? tauriStorage : browserStorage;
