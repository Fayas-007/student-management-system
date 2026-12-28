import type { OfferingChoices } from "@/components/offerings/OfferingSheet";
import { read } from "./api";
import type { Batch, Course, Teacher, Term } from "./types";

// The lists behind the filters and the form of course offerings. Only
// administrators may read the list of teachers.
export async function loadOfferingChoices(admin: boolean): Promise<OfferingChoices> {
  const [courses, terms, teachers, batches] = await Promise.all([
    admin ? read<Course[]>("/api/courses") : [],
    read<Term[]>("/api/terms"),
    admin ? read<Teacher[]>("/api/teachers") : [],
    read<Batch[]>("/api/batches"),
  ]);

  return { courses, terms, teachers, batches };
}
