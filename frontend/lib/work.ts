import { read } from "./api";
import type { Assignment, WaitingWork } from "./types";

export type ToMark = WaitingWork & { assignment: Assignment };

// Work without marks, oldest first: all of it for an administrator, a teacher's own for a teacher.
export const loadWaiting = () => read<WaitingWork[]>("/api/submissions/waiting");

// The same with the assignments that the work is for.
export function toMarkIn(assignments: Assignment[], waiting: WaitingWork[]): ToMark[] {
  const byId = new Map(assignments.map((a) => [a.id, a]));

  return waiting.flatMap((work) => {
    const assignment = byId.get(work.assignmentId);
    return assignment ? [{ ...work, assignment }] : [];
  });
}
