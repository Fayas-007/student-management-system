"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { read } from "@/lib/api";
import { isToDo } from "@/lib/assignments";
import type { Role } from "@/lib/navigation";
import { loadStats } from "@/lib/stats";
import type { Assignment } from "@/lib/types";
import { loadWaiting } from "@/lib/work";
import { useLoad } from "./useLoad";

const MAX_AGE = 60_000;

// By the address of the page. `about` is read out after the number.
export type MenuCounts = Record<string, { value: number; about: string }>;

async function load(role: Role): Promise<MenuCounts> {
  if (role === "ADMIN") {
    const stats = await loadStats();
    return {
      "/dashboard/people": { value: stats.waitingAccounts, about: "waiting for approval" },
      "/dashboard/students": { value: stats.studentsWithoutBatch, about: "with no batch" },
      "/dashboard/offerings": { value: stats.offeringsWithoutTeacher, about: "with no teacher" },
    };
  }

  const waiting =
    role === "TEACHER"
      ? { value: (await loadWaiting()).length, about: "to mark" }
      : { value: (await read<Assignment[]>("/api/assignments")).filter((a) => isToDo(a)).length, about: "to hand in" };
  return { "/dashboard/assignments": waiting };
}

const NOTHING: MenuCounts = {};

// What waits for the user, shown as numbers in the menu. Checked again when another page
// opens, at most once a minute. The menu works without the numbers when that fails.
export function useMenuCounts(role: Role) {
  const pathname = usePathname();
  const { data, reload } = useLoad(useCallback(() => load(role), [role]));
  // 0: useLoad has asked for the first numbers itself.
  const checked = useRef(0);

  useEffect(() => {
    const now = Date.now();
    if (checked.current === 0) checked.current = now;
    if (now - checked.current < MAX_AGE) return;
    checked.current = now;
    void reload();
  }, [pathname, reload]);

  return data ?? NOTHING;
}
