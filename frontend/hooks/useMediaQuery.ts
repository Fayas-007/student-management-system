"use client";

import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

// Matches Tailwind's max-lg: the menu shows only its icons.
export function useIsNarrow() {
  return useMediaQuery("(width < 64rem)");
}

// Matches Tailwind's max-md.
export function useIsPhone() {
  return useMediaQuery("(width < 48rem)");
}
