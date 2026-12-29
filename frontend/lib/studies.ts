import { read } from "./api";
import { isCurrent } from "./courses";
import type { MyCourse, ProgramCourse, Student, StudentProgram } from "./types";

// The programs that a student follows now. A program is finished when its batch graduated.
export const currentPrograms = (student: Student) => student.programs.filter((p) => !p.finished);

// "HND, batch 25.1"
export function programDetail(p: StudentProgram) {
  return [p.title, p.batchName && `batch ${p.batchName}`].filter(Boolean).join(", ");
}

export type Curriculum = { program: StudentProgram; courses: ProgramCourse[] };

// The subjects of each program of a student, to show the student's own subjects under it.
export function loadCurricula(student: Student): Promise<Curriculum[]> {
  return Promise.all(
    student.programs
      .filter((p) => p.programId !== null)
      .map(async (program) => ({
        program,
        courses: await read<ProgramCourse[]>(`/api/programs/${program.programId}/courses`),
      }))
  );
}

export type ProgramGroup<T> = { curriculum: Curriculum | null; items: T[] };

// Puts each subject under the program that it belongs to: the one of its batch, or else the
// first one that has the subject. What fits nowhere comes last, without a program.
export function groupByProgram<T>(
  curricula: Curriculum[],
  items: T[],
  of: (item: T) => { courseId: number; batchId?: number | null }
): ProgramGroup<T>[] {
  const groups: ProgramGroup<T>[] = curricula.map((curriculum) => ({ curriculum, items: [] }));
  const others: T[] = [];

  for (const item of items) {
    const { courseId, batchId } = of(item);
    const group =
      groups.find((g) => batchId && g.curriculum!.program.batchId === batchId) ??
      groups.find((g) => g.curriculum!.courses.some((c) => c.courseId === courseId));
    (group?.items ?? others).push(item);
  }

  return others.length ? [...groups, { curriculum: null, items: others }] : groups;
}

// The subjects of a program in three groups. A repeated subject is one subject, and the
// running attempt counts. later: the student has not started them.
export function programParts(curriculum: Curriculum | null, courses: MyCourse[]) {
  const taken = new Set(courses.map((c) => c.offering.courseId));
  const now = new Set(courses.filter(isCurrent).map((c) => c.offering.courseId)).size;
  const later = (curriculum?.courses ?? []).filter((c) => !taken.has(c.courseId)).sort((a, b) => a.semester - b.semester);

  return { past: taken.size - now, now, later, total: taken.size + later.length };
}
