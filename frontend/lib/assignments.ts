import type { Tone } from "@/components/ui/Badge";
import { api } from "./api";
import { joinDateTime } from "./format";
import type { Assignment } from "./types";

const DAY = 24 * 60 * 60 * 1000;

// Same limits as FileStorageService in the backend.
export const MAX_FILES = 5;
export const FILE_TYPES = ".pdf .doc .docx .ppt .pptx .xls .xlsx .csv .txt .png .jpg .jpeg .zip".split(" ");

export function isPastDue(a: Assignment, now = Date.now()) {
  return new Date(a.dueAt).getTime() < now;
}

// Only to choose what to show: the server decides if work is accepted.
export function canHandIn(a: Assignment, now = Date.now()) {
  return a.status === "PUBLISHED" && a.mySubmission?.status !== "GRADED" && (a.allowLate || !isPastDue(a, now));
}

// Not handed in yet, and still possible.
export function isToDo(a: Assignment, now = Date.now()) {
  return !a.mySubmission && canHandIn(a, now);
}

export function isDueWithin(a: Assignment, days: number, now = Date.now()) {
  return !isPastDue(a, now) && new Date(a.dueAt).getTime() < now + days * DAY;
}

// Where a student is with an assignment.
export function workState(a: Assignment, now = Date.now()): { text: string; tone: Tone } {
  const mine = a.mySubmission;

  if (mine?.status === "GRADED") return { text: `${mine.marks} / ${a.maxMarks}`, tone: "ok" };
  if (mine) return mine.late ? { text: "Handed in late", tone: "warn" } : { text: "Handed in", tone: "accent" };
  if (!canHandIn(a, now)) return { text: "Not handed in", tone: "danger" };
  if (isPastDue(a, now)) return { text: "Overdue", tone: "danger" };
  if (isDueWithin(a, 2, now)) return { text: "Due soon", tone: "warn" };
  return { text: "To do", tone: "neutral" };
}

export function byDueDate(a: Assignment, b: Assignment) {
  return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
}

export type AssignmentValues = {
  title: string;
  description: string;
  day: string;
  clock: string;
  maxMarks: string;
  weightPercent: string;
  allowLate: boolean;
  status: Assignment["status"];
};

export function assignmentBody(v: AssignmentValues) {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    dueAt: joinDateTime(v.day, v.clock),
    maxMarks: Number(v.maxMarks),
    weightPercent: Number(v.weightPercent),
    allowLate: v.allowLate,
    status: v.status,
  };
}

// The API replaces all fields, so the others are sent as they are.
export function changeStatus(a: Assignment, status: Assignment["status"]) {
  const { title, description, dueAt, maxMarks, weightPercent, allowLate } = a;

  return api<Assignment>(`/api/assignments/${a.id}`, {
    method: "PUT",
    body: JSON.stringify({ title, description, dueAt, maxMarks, weightPercent, allowLate, status }),
  });
}
