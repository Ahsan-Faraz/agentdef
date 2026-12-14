"use client";

import { useSyncExternalStore } from "react";

/**
 * Small UI stores shared across the dashboard shell:
 * - search: the topbar query, read by the Detections page
 * - toasts: short confirmations with an optional Undo
 */

type Listener = () => void;
function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    initial,
  };
}

/* ---------------- search ---------------- */

const searchStore = createStore("");

export function useSearch() {
  return useSyncExternalStore(searchStore.subscribe, searchStore.get, () => searchStore.initial);
}
export const setSearch = (q: string) => searchStore.set(q);

/* ---------------- toasts ---------------- */

export interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

const toastStore = createStore<Toast[]>([]);
let seq = 0;

export function useToasts() {
  return useSyncExternalStore(toastStore.subscribe, toastStore.get, () => toastStore.initial);
}

export function toast(message: string, undo?: () => void) {
  const id = ++seq;
  toastStore.set([...toastStore.get().slice(-2), { id, message, undo }]);
  setTimeout(() => dismissToast(id), 6000);
}

export function dismissToast(id: number) {
  toastStore.set(toastStore.get().filter((t) => t.id !== id));
}
