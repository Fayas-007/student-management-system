"use client";

import { StaffAssignments } from "@/components/assignments/StaffAssignments";
import { StudentAssignments } from "@/components/assignments/StudentAssignments";
import { useRole } from "@/hooks/useRole";

export default function AssignmentsPage() {
  return useRole() === "STUDENT" ? <StudentAssignments /> : <StaffAssignments />;
}
