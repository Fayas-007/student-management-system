"use client";

import { AdminHome } from "@/components/home/AdminHome";
import { StudentHome } from "@/components/home/StudentHome";
import { TeacherHome } from "@/components/home/TeacherHome";
import { useRole } from "@/hooks/useRole";

export default function DashboardPage() {
  const role = useRole();

  if (role === "ADMIN") return <AdminHome />;
  if (role === "TEACHER") return <TeacherHome />;
  return <StudentHome />;
}
