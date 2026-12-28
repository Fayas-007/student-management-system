"use client";

import { MyResults } from "@/components/results/MyResults";
import { ResultCourses } from "@/components/results/ResultCourses";
import { useRole } from "@/hooks/useRole";

export default function ResultsPage() {
  return useRole() === "STUDENT" ? <MyResults /> : <ResultCourses />;
}
