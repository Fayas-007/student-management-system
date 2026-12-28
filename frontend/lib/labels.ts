import type { Tone } from "@/components/ui/Badge";
import type { AssessmentKind, Batch, Offering, User } from "./types";

// Words and colours for the codes that the API uses.

export const roleLabels: Record<User["role"], string> = {
  STUDENT: "Student",
  TEACHER: "Teacher",
  ADMIN: "Administrator",
};

type Label = { text: string; tone: Tone };

const statuses: Record<string, Label> = {
  ACTIVE: { text: "Active", tone: "accent" },
  GRADUATED: { text: "Graduated", tone: "neutral" },
  ARCHIVED: { text: "Archived", tone: "neutral" },
  OPEN: { text: "Open", tone: "accent" },
  DRAFT: { text: "Draft", tone: "neutral" },
  PUBLISHED: { text: "Published", tone: "accent" },
  CLOSED: { text: "Closed", tone: "neutral" },
};

export function statusLabel(status: string): Label {
  return statuses[status] ?? { text: status, tone: "neutral" };
}

export function fullName(person: { firstName: string | null; lastName: string | null }) {
  return `${person.firstName ?? ""} ${person.lastName ?? ""}`.trim();
}

// "25.1 (HNDC)": two programs can have a batch with the same name.
export function batchLabel(batch: Pick<Batch, "name" | "programCode">) {
  return batch.programCode ? `${batch.name} (${batch.programCode})` : batch.name;
}

export function offeringLabel(o: Pick<Offering, "courseCode" | "courseName">) {
  return `${o.courseCode} ${o.courseName}`;
}

// "2026 Semester 2, batch 25.1, Dilani Wickramasinghe"
export function offeringDetail(o: Pick<Offering, "termName" | "batchName" | "teacherName">) {
  return [o.termName, o.batchName ? `batch ${o.batchName}` : "all batches", o.teacherName ?? "no teacher"].join(", ");
}

// "2 years", "18 months"
export function duration(months: number) {
  if (months % 12) return months === 1 ? "1 month" : `${months} months`;
  return months === 12 ? "1 year" : `${months / 12} years`;
}

export function count(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export const examKinds: Record<AssessmentKind, string> = {
  EXAM: "Exam",
  QUIZ: "Quiz",
  PRACTICAL: "Practical",
  OTHER: "Other",
};
