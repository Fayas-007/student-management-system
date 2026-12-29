"use client";

import { BookOpen, GraduationCap, Layers, type LucideIcon, Presentation, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { batchLabel, fullName, offeringLabel } from "@/lib/labels";
import type { Role } from "@/lib/navigation";
import type { Batch, MyCourse, Offering, Student, User } from "@/lib/types";

export type Found = { href: string; label: string; detail?: string; group: string; icon: LucideIcon };

const PER_GROUP = 5;

async function list<T>(path: string, search: string) {
  const page = await api<{ items: T[] }>(`${path}?page=0&size=${PER_GROUP}&search=${encodeURIComponent(search)}`);
  return page.items;
}

async function findOfferings(search: string): Promise<Found[]> {
  return (await list<Offering>("/api/offerings", search)).map((o) => ({
    href: `/dashboard/offerings/${o.id}`,
    label: offeringLabel(o),
    detail: o.termName,
    group: "Subject offerings",
    icon: Presentation,
  }));
}

const finders: Record<Role, ((search: string) => Promise<Found[]>)[]> = {
  ADMIN: [
    async (search) =>
      (await list<User>("/api/users", search)).map((u) => ({
        href: `/dashboard/people?search=${encodeURIComponent(u.email)}`,
        label: fullName(u) || u.email,
        detail: fullName(u) ? u.email : undefined,
        group: "Users",
        icon: Users,
      })),
    findOfferings,
    async (search) =>
      (await list<Batch>("/api/batches", search)).map((b) => ({
        href: `/dashboard/batches/${b.id}`,
        label: `Batch ${batchLabel(b)}`,
        detail: b.programName ?? undefined,
        group: "Batches",
        icon: Layers,
      })),
  ],
  TEACHER: [
    findOfferings,
    async (search) =>
      (await list<Student>("/api/students", search)).map((s) => ({
        href: `/dashboard/students?search=${encodeURIComponent(s.email)}`,
        label: fullName(s),
        detail: s.email,
        group: "Students",
        icon: GraduationCap,
      })),
  ],
  // The search box narrows this short list itself.
  STUDENT: [
    async () =>
      (await api<MyCourse[]>("/api/offerings/mine")).map(({ offering: o }) => ({
        href: `/dashboard/my-subjects/${o.id}`,
        label: offeringLabel(o),
        detail: o.termName,
        group: "My subjects",
        icon: BookOpen,
      })),
  ],
};

// Searches the server when the typing pauses, from two letters on.
export function useRecordSearch(role: Role, query: string): Found[] {
  const [found, setFound] = useState<{ query: string; items: Found[] }>({ query: "", items: [] });
  const search = query.trim();

  useEffect(() => {
    if (search.length < 2) return;
    let current = true;

    const timer = setTimeout(async () => {
      // One list that fails does not hide the others.
      const results = await Promise.allSettled(finders[role].map((find) => find(search)));
      if (!current) return;
      setFound({ query: search, items: results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])) });
    }, 200);

    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [role, search]);

  // Older results stay while new ones load. The search box filters them too.
  return search.length < 2 ? [] : found.items;
}
