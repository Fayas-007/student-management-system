"use client";

import { useSearchParams } from "next/navigation";

// Search and filters kept in the address, so that a link, a reload and the Back button
// all show the same list. `defaults` holds every name with its value when it is not set.
export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const params = useSearchParams();
  const values = { ...defaults };

  for (const name in defaults) {
    values[name] = (params.get(name) ?? defaults[name]) as T[typeof name];
  }

  function set(changes: Partial<T>) {
    const next = new URLSearchParams(window.location.search);

    for (const [name, value] of Object.entries(changes)) {
      if (value === defaults[name]) next.delete(name);
      else next.set(name, value ?? "");
    }

    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  return [values, set] as const;
}
