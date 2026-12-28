"use client";

import { useSyncExternalStore } from "react";

const CHANGED = "nexora:stored";

function subscribe(onChange: () => void) {
  // "storage" only fires in other tabs, so writes in this tab send their own event.
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function setStoredValue(key: string, value: string) {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event(CHANGED));
}

// A localStorage value: undefined while the page starts up, null when there is none.
export function useStoredValue(key: string) {
  return useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => localStorage.getItem(key),
    () => undefined
  );
}
