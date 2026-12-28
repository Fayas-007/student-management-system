import { redirect } from "next/navigation";

// Academic setup is now split into Programs, Batches and Terms.
export default function AcademicsPage() {
  redirect("/dashboard/programs");
}
