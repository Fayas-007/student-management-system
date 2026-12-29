"use client";

import { matches } from "@/components/ui/Combobox";
import { CourseCode } from "@/components/ui/Cells";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { ShowMore, useShowMore } from "@/components/ui/ShowMore";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { count } from "@/lib/labels";
import type { Course, Department } from "@/lib/types";

async function loadCatalog() {
  const [courses, departments] = await Promise.all([
    read<Course[]>("/api/courses"),
    read<Department[]>("/api/departments"),
  ]);
  return { courses: courses.sort((a, b) => a.code.localeCompare(b.code)), departments };
}

export default function CourseCatalogPage() {
  const { data, error, reload } = useLoad(loadCatalog);
  const [filters, setFilters] = useUrlFilters({ search: "", department: "" });

  const shown = data?.courses.filter(
    (c) =>
      (!filters.department || String(c.departmentId) === filters.department) &&
      matches(`${c.code} ${c.name} ${c.description ?? ""}`, filters.search.trim())
  );
  // One group for each department, and one for courses without a department.
  const groups = [...(data?.departments ?? []), { id: null, name: "Other subjects", description: null }]
    .map((d) => ({ ...d, courses: shown?.filter((c) => c.departmentId === d.id) ?? [] }))
    .filter((d) => d.courses.length > 0);

  return (
    <>
      <PageHeader
        title="Subject catalog"
        count={shown?.length}
        description="Every subject that the institute teaches. To join one, ask the office."
      />
      <Toolbar>
        <SearchField label="Search subjects" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip
          label="Department"
          options={(data?.departments ?? []).map((d) => ({ value: String(d.id), label: d.name }))}
          value={filters.department}
          onChange={(department) => setFilters({ department })}
        />
      </Toolbar>

      {!data && error && (
        <Panel>
          <ErrorState title="The catalog could not be loaded" message={error} onRetry={reload} />
        </Panel>
      )}
      {!data && !error && <Skeleton className="h-64 w-full" />}
      {shown?.length === 0 && (
        <Panel>
          {data?.courses.length ? (
            <EmptyState title="No subjects match">Try another word, or clear the department filter.</EmptyState>
          ) : (
            <EmptyState title="No subjects yet">The institute has not added its subjects.</EmptyState>
          )}
        </Panel>
      )}
      <div className="space-y-6">
        {groups.map((d) => (
          <Panel key={d.id ?? "none"} title={d.name}>
            <Courses courses={d.courses} />
          </Panel>
        ))}
      </div>
    </>
  );
}

function Courses({ courses }: { courses: Course[] }) {
  const { visible, more } = useShowMore(courses);

  return (
    <>
      <ul data-cascade className="grid @2xl:grid-cols-2">
        {visible.map((c) => (
          <li key={c.id} className="flex items-start gap-3 border-t border-line p-4 transition-colors first:border-t-0 hover:bg-paper @2xl:odd:border-r @2xl:nth-2:border-t-0">
            <CourseCode code={c.code} />
            <div className="min-w-0 flex-1 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-medium">{c.name}</h3>
                <span className="shrink-0 text-ui text-muted">{count(c.credits, "credit")}</span>
              </div>
              <p className="mt-0.5 break-words text-muted">{c.description || "No description yet."}</p>
            </div>
          </li>
        ))}
      </ul>
      <ShowMore {...more} className="border-t border-line px-4 py-3" />
    </>
  );
}
