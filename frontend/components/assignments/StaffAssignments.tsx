"use client";

import { CalendarClock, FileText, Inbox, PencilLine, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { matches } from "@/components/ui/Combobox";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { isDueWithin, isPastDue } from "@/lib/assignments";
import { sum } from "@/lib/stats";
import type { Assignment, Offering } from "@/lib/types";
import { AssignmentSheet } from "./AssignmentSheet";
import { AssignmentTable } from "./AssignmentTable";

const loadAssignments = () => read<Assignment[]>("/api/assignments");
const loadOfferings = () => read<Offering[]>("/api/offerings");

export function StaffAssignments() {
  const router = useRouter();
  const [filters, setFilters] = useUrlFilters({ search: "", term: "", status: "" });
  const assignments = useLoad(loadAssignments);
  const offerings = useLoad(loadOfferings);
  const creator = useSheet<null>();

  const terms = [...new Set((assignments.data ?? []).map((a) => a.termName))];
  const shown =
    assignments.data?.filter(
      (a) =>
        (!filters.term || a.termName === filters.term) &&
        (!filters.status || a.status === filters.status) &&
        matches(`${a.title} ${a.courseCode} ${a.courseName} ${a.batchName ?? ""}`, filters.search.trim())
    ) ?? null;

  const published = assignments.data?.filter((a) => a.status === "PUBLISHED");
  const studentCount = (a: Assignment) => offerings.data?.find((o) => o.id === a.offeringId)?.enrolledCount ?? null;

  return (
    <>
      <PageHeader
        title="Assignments"
        count={shown?.length}
        description="Work that students hand in. Open an assignment to see the answers and give marks."
        actions={
          <Button variant="primary" disabled={!offerings.data?.length} onClick={() => creator.show()}>
            <Plus aria-hidden className="size-4" />
            New assignment
          </Button>
        }
      />
      <Stats
        failed={Boolean(assignments.error)}
        items={[
          {
            icon: FileText,
            tone: "orange",
            label: "Open for students",
            value: published?.filter((a) => !isPastDue(a)).length,
            href: "/dashboard/assignments?status=PUBLISHED",
          },
          {
            icon: CalendarClock,
            tone: "rose",
            label: "Due within 7 days",
            value: published?.filter((a) => isDueWithin(a, 7)).length,
          },
          {
            icon: Inbox,
            tone: "blue",
            label: "Answers handed in",
            value: assignments.data ? sum(assignments.data, (a) => a.submissionCount ?? 0) : undefined,
          },
          {
            icon: PencilLine,
            tone: "violet",
            label: "Drafts to publish",
            value: assignments.data?.filter((a) => a.status === "DRAFT").length,
            href: "/dashboard/assignments?status=DRAFT",
            warn: true,
          },
        ]}
      />
      <Toolbar>
        <SearchField
          label="Search title or course"
          value={filters.search}
          onChange={(search) => setFilters({ search })}
        />
        <FilterChip
          label="Term"
          options={terms.map((term) => ({ value: term, label: term }))}
          value={filters.term}
          onChange={(term) => setFilters({ term })}
        />
        <FilterChip
          label="Status"
          options={[
            { value: "DRAFT", label: "Draft" },
            { value: "PUBLISHED", label: "Published" },
            { value: "CLOSED", label: "Closed" },
          ]}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
      </Toolbar>

      <AssignmentTable
        rows={shown}
        studentCount={studentCount}
        error={assignments.error}
        onRetry={assignments.reload}
        onChanged={assignments.reload}
        empty={
          assignments.data?.length ? (
            <EmptyState title="No assignments match">Try another word, or clear a filter.</EmptyState>
          ) : (
            <EmptyState title="No assignments yet">
              {offerings.data?.length === 0
                ? "You need a course offering first."
                : "Create the first one. Students see it when you publish it."}
            </EmptyState>
          )
        }
      />

      <AssignmentSheet
        key={`${creator.id}-${offerings.data ? "ready" : "loading"}`}
        open={creator.open}
        assignment={null}
        offerings={offerings.data ?? []}
        onClose={creator.close}
        onSaved={(saved) => router.push(`/dashboard/assignments/${saved.id}`)}
      />
    </>
  );
}
