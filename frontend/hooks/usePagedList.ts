"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServerList, Sort } from "@/components/ui/DataTable";
import { read } from "@/lib/api";
import { useLoad } from "./useLoad";

type Page<T> = { items: T[]; page: number; size: number; totalItems: number; totalPages: number };

function useSettled<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return settled;
}

// A list that the server searches, filters, sorts and cuts into pages.
// Pass `list.table` to a DataTable: <DataTable {...list.table} columns={...} />
export function usePagedList<T>(
  path: string,
  {
    search = "",
    filters = {},
    defaultSort,
    pageSize = 25,
  }: {
    search?: string;
    // Empty values are left out.
    filters?: Record<string, string | number | null | undefined>;
    defaultSort?: Sort;
    pageSize?: number;
  } = {}
) {
  const [sort, setSort] = useState(defaultSort);
  const [place, setPlace] = useState({ query: "", page: 0 });

  // One request when the typing pauses, not one for each letter.
  const settledSearch = useSettled(search.trim(), 250);

  const params = new URLSearchParams();
  if (settledSearch) params.set("search", settledSearch);
  for (const [name, value] of Object.entries(filters)) {
    if (value !== "" && value !== null && value !== undefined) params.set(name, String(value));
  }
  const filtered = params.size > 0;
  if (sort) {
    params.set("sort", sort.key);
    params.set("dir", sort.down ? "desc" : "asc");
  }
  const query = params.toString();
  // A new search, filter or order starts at the first page again.
  const page = place.query === query ? place.page : 0;

  const load = useCallback(
    () => read<Page<T>>(`${path}?page=${page}&size=${pageSize}${query && `&${query}`}`),
    [path, page, pageSize, query]
  );
  const { data, error, loading, reload } = useLoad(load);

  // The last row of the last page was deleted: go to the page before it.
  if (data && data.items.length === 0 && data.page === page && page > 0) {
    setPlace({ query, page: Math.max(0, data.totalPages - 1) });
  }

  return {
    total: data?.totalItems,
    // True when a search or filter is on: an empty list then means "nothing matches".
    filtered,
    loading,
    reload,
    table: {
      rows: error ? null : (data?.items ?? null),
      error,
      onRetry: reload,
      server: {
        page,
        pageSize,
        total: data?.totalItems ?? 0,
        sort,
        onPage: (next: number) => setPlace({ query, page: next }),
        onSort: setSort,
      } satisfies ServerList,
    },
  };
}
