import { today } from "./format";
import type { MyCourse } from "./types";

// Running now or soon, and without a final grade.
export function isCurrent({ offering, grade }: MyCourse) {
  return !grade && offering.status === "OPEN" && (!offering.endDate || offering.endDate >= today());
}

// Without an entry that is only a leftover: no grade, no teacher, and the same subject is
// there once more with a teacher.
export const withoutLeftovers = (courses: MyCourse[]) =>
  courses.filter(
    (c) =>
      c.grade ||
      c.offering.teacherId ||
      !courses.some((other) => other.offering.courseId === c.offering.courseId && other.offering.teacherId)
  );
