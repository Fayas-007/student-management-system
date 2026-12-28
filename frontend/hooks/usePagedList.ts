"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServerList, Sort } from "@/components/ui/DataTable";
import { FIRST_ROWS } from "@/components/ui/ShowMore";
import { read } from "@/lib/api";
import { useLoad } from "./useLoad";

type Page<T> = { items: T[]; totalItems: number };

// The API sends at most this many rows in one answer.
const MAX_SIZE = 100;

function useSettled<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return settled;
}

// A list that the server searches, filters and sorts. It starts with ten rows, and "Show more" asks for more.
// Pass `list.table` to a DataTable: <DataTable {...list.table} columns={...} />
export function usePagedList<T>(
  path: string,
  {
    search = "",
    filters = {},
    defaultSort,
  }: {
    search?: string;
    // Empty values are left out.
    filters?: Record<string, string | number | null | undefined>;
    defaultSort?: Sort;
  } = {}
) {
  const [sort, setSort] = useState(defaultSort);
  const [place, setPlace] = useState({ filter: "", limit: FIRST_ROWS });

  // One request when the typing pauses, not one for each letter.
  const settledSearch = useSettled(search.trim(), 250);

  const params = new URLSearchParams();
  if (settledSearch) params.set("search", settledSearch);
  for (const [name, value] of Object.entries(filters)) {
    if (value !== "" && value !== null && value !== undefined) params.set(name, String(value));
  }
  const filtered = params.size > 0;
  // A new search or filter starts with ten rows again. Another order keeps the number of rows.
  const filter = params.toString();
  const limit = place.filter === filter ? place.limit : FIRST_ROWS;

  if (sort) {
    params.set("sort", sort.key);
    params.set("dir", sort.down ? "desc" : "asc");
  }
  const query = params.toString();

  const load = useCallback(async () => {
    const size = Math.min(limit, MAX_SIZE);
    const pages = await Promise.all(
      Array.from({ length: Math.ceil(limit / size) }, (_, page) =>
        read<Page<T>>(`${path}?page=${page}&size=${size}${query && `&${query}`}`)
      )
    );
    return { items: pages.flatMap((p) => p.items), total: pages[0].totalItems };
  }, [path, limit, query]);
  const { data, error, loading, reload } = useLoad(load);

  // While more rows are on their way, the rows from before stay.
  const rows = data?.items.slice(0, limit) ?? null;
  const total = data?.total ?? 0;

  return {
    total: data?.total,
    // True when a search or filter is on: an empty list then means "nothing matches".
    filtered,
    loading,
    reload,
    table: {
      rows: error ? null : rows,
      error,
      onRetry: reload,
      server: {
        total,
        loadingMore: rows !== null && rows.length < Math.min(limit, total),
        onLimit: (next: number) => setPlace({ filter, limit: next }),
        sort,
        onSort: setSort,
      } satisfies ServerList,
    },
  };
}
