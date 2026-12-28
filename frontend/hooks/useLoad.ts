"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onCacheChanged } from "@/lib/cache";
import { errorMessage } from "@/lib/errors";

type State<T> = { data: T | null; error: string; loading: boolean };

// Loads data for a page. Wrap `load` in useCallback, or define it outside the component.
// Data from read() is shown at once when it was loaded before, and again when it changed.
// reload() keeps the old data on screen until the new data arrives.
export function useLoad<T>(load: () => Promise<T>, fallback = "The page could not be loaded.") {
  const [state, setState] = useState<State<T>>({ data: null, error: "", loading: true });
  const latest = useRef(0);

  const run = useCallback(async () => {
    const id = ++latest.current;

    try {
      const data = await load();
      if (id === latest.current) setState({ data, error: "", loading: false });
    } catch (e) {
      if (id === latest.current) {
        setState((s) => ({ ...s, error: errorMessage(e, fallback), loading: false }));
      }
    }
  }, [load, fallback]);

  useEffect(() => {
    const counter = latest;
    void run();
    const stopListening = onCacheChanged(() => void run());

    return () => {
      stopListening();
      counter.current++;
    };
  }, [run]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: "", loading: true }));
    return run();
  }, [run]);

  return { ...state, reload };
}
