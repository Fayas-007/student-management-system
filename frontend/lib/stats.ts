import { read } from "./api";
import type { InstituteStats, Offering } from "./types";

const DAY = 24 * 60 * 60 * 1000;

// How many rows a list has, without loading them. `query` is for example "role=STUDENT".
export async function countOf(path: string, query = "") {
  const page = await read<{ totalItems: number }>(`${path}?page=0&size=1${query && `&${query}`}`);
  return page.totalItems;
}

// For administrators: all the counts of the institute in one request.
export const loadStats = () => read<InstituteStats>("/api/stats");

export function sum<T>(rows: T[], value: (row: T) => number) {
  return rows.reduce((total, row) => total + value(row), 0);
}

// Groups rows by a key, for example the batches of each program.
export function groupBy<T, K>(rows: T[], key: (row: T) => K) {
  const groups = new Map<K, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
}

// True for a day from today until `days` later.
export function isSoon(day: string | null, days: number, now = Date.now()) {
  if (!day) return false;
  const time = new Date(day).getTime();
  return time > now - DAY && time < now + days * DAY;
}

export function offeringNumbers(offerings: Offering[]) {
  const open = offerings.filter((o) => o.status === "OPEN");
  const limited = open.filter((o) => o.capacity);

  return {
    open: open.length,
    closed: offerings.length - open.length,
    noTeacher: open.filter((o) => o.teacherId === null).length,
    noStudents: open.filter((o) => o.enrolledCount === 0).length,
    places: sum(limited, (o) => o.capacity ?? 0),
    taken: sum(limited, (o) => o.enrolledCount),
    batches: new Set(open.flatMap((o) => (o.batchId === null ? [] : [o.batchId]))).size,
    courses: new Set(open.map((o) => o.courseId)).size,
  };
}
