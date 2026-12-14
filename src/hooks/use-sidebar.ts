"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny global store for the dashboard sidebar.
 * - collapsed: desktop icon-rail mode, persisted in localStorage
 * - mobileOpen: off-canvas drawer on small screens (not persisted)
 */
type State = { collapsed: boolean; mobileOpen: boolean };

const KEY = "aegis:sidebar-collapsed";
let state: State = { collapsed: false, mobileOpen: false };
let loaded = false;
const listeners = new Set<() => void>();

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    const saved = window.localStorage.getItem(KEY) === "1";
    if (saved !== state.collapsed) queueMicrotask(() => emit({ collapsed: saved }));
  }
  listeners.add(l);
  return () => listeners.delete(l);
}

const serverState: State = { collapsed: false, mobileOpen: false };

export function useSidebar() {
  const s = useSyncExternalStore(subscribe, () => state, () => serverState);
  return {
    ...s,
    toggleCollapsed: () => {
      const collapsed = !state.collapsed;
      window.localStorage.setItem(KEY, collapsed ? "1" : "0");
      emit({ collapsed });
    },
    openMobile: () => emit({ mobileOpen: true }),
    closeMobile: () => emit({ mobileOpen: false }),
  };
}
