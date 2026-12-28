"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/errors";
import type { Feed } from "@/lib/notifications";

// A newest-first list that grows with "Show older". Wrap `load` in useCallback, or
// define it outside the component.
export function useFeed<T extends { id: number }>(
  load: (before?: number) => Promise<Feed<T>>,
  fallback: string
) {
  const [items, setItems] = useState<T[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  // An answer for an older request, for example another filter, is ignored.
  const latest = useRef(0);

  const run = useCallback(
    async (before?: number) => {
      const id = ++latest.current;

      try {
        const feed = await load(before);
        if (id !== latest.current) return;
        setItems((old) => (before ? [...(old ?? []), ...feed.items] : feed.items));
        setHasMore(feed.hasMore);
        setError("");
      } catch (e) {
        if (id === latest.current) setError(errorMessage(e, fallback));
      }
    },
    [load, fallback]
  );

  useEffect(() => {
    const counter = latest;

    async function loadFirst() {
      await run();
    }

    void loadFirst();

    return () => {
      counter.current++;
    };
  }, [run]);

  async function loadMore() {
    setLoadingMore(true);
    await run(items?.at(-1)?.id);
    setLoadingMore(false);
  }

  return { items, setItems, hasMore, error, loadingMore, loadMore, reload: () => run() };
}
