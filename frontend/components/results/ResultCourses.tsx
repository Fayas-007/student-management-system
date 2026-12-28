"use client";

import { Award, GraduationCap, Layers, Presentation } from "lucide-react";
import { useState } from "react";
import { matches } from "@/components/ui/Combobox";
import { CourseCell, PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { offeringLabel } from "@/lib/labels";
import { offeringNumbers, sum } from "@/lib/stats";
import type { Offering } from "@/lib/types";

const loadOfferings = () => read<Offering[]>("/api/offerings");

// Staff choose a course here. The API gives teachers only their own.
export function ResultCourses() {
  const { data, error, reload } = useLoad(loadOfferings);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  const terms = [...new Set((data ?? []).map((o) => o.termName))];
  const shown =
    data?.filter((o) => (!term || o.termName === term) && matches(`${offeringLabel(o)} ${o.teacherName ?? ""}`, search.trim())) ??
    null;

  const numbers = data && offeringNumbers(data);

  return (
    <>
      <PageHeader
        title="Exams and results"
        description="Open a course to add exams, enter marks and publish the final results."
      />
      <Stats
        failed={Boolean(error)}
        items={[
          { icon: Presentation, tone: "teal", label: "Open courses", value: numbers?.open },
          { icon: Award, tone: "violet", label: "Closed courses", value: numbers?.closed },
          {
            icon: GraduationCap,
            tone: "blue",
            label: "Enrollments",
            value: data && sum(data, (o) => o.enrolledCount),
            detail: "each one gets a final result",
          },
          { icon: Layers, tone: "violet", label: "Batches", value: numbers?.batches, detail: "with an open course" },
        ]}
      />
      <Toolbar>
        <SearchField label="Search course or teacher" value={search} onChange={setSearch} />
        <FilterChip
          label="Term"
          options={terms.map((name) => ({ value: name, label: name }))}
          value={term}
          onChange={setTerm}
        />
      </Toolbar>
      <DataTable
        label="Courses"
        rows={shown}
        error={error}
        onRetry={reload}
        rowKey={(o) => o.id}
        rowName={offeringLabel}
        defaultSort={{ key: "term", down: true }}
        columns={[
          {
            key: "course",
            header: "Course",
            sort: offeringLabel,
            cell: (o) => <CourseCell code={o.courseCode} name={o.courseName} href={`/dashboard/results/${o.id}`} />,
          },
          { key: "term", header: "Term", sort: (o) => o.startDate, cell: (o) => o.termName },
          { key: "batch", header: "Batch", sort: (o) => o.batchName, cell: (o) => o.batchName ?? "All" },
          {
            key: "teacher",
            header: "Teacher",
            sort: (o) => o.teacherName,
            cell: (o) =>
              o.teacherName ? <PersonCell name={o.teacherName} /> : <span className="text-warn">No teacher</span>,
          },
          { key: "students", header: "Students", number: true, sort: (o) => o.enrolledCount, cell: (o) => o.enrolledCount },
        ]}
        empty={
          data?.length ? (
            <EmptyState title="No courses match">Try another word, or clear the term filter.</EmptyState>
          ) : (
            <EmptyState title="No courses yet">A course shows up here when it is offered in a term.</EmptyState>
          )
        }
      />
    </>
  );
}
