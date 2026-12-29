"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { CourseCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { isPastDue, isToDo, workState } from "@/lib/assignments";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { Assignment } from "@/lib/types";
import { NextDays } from "./NextDays";

const loadAssignments = () => read<Assignment[]>("/api/assignments");

export function StudentAssignments() {
  const { data, error, reload } = useLoad(loadAssignments);
  const [tab, setTab] = useState<"todo" | "done">("todo");

  const todo = data?.filter((a) => isToDo(a));
  const done = data?.filter((a) => !isToDo(a));

  return (
    <>
      <PageHeader
        title="Assignments"
        count={data?.length}
        description="Open an assignment to read it, hand in your work and see your marks."
      />
      {todo && <NextDays assignments={todo} />}
      <Tabs
        label="Assignments"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: "todo", label: "To do", count: todo?.length },
          { key: "done", label: "Done and closed", count: done?.length },
        ]}
      >
        <DataTable
          key={tab}
          label="Assignments"
          rows={(tab === "todo" ? todo : done) ?? null}
          error={error}
          onRetry={reload}
          rowKey={(a) => a.id}
          rowName={(a) => a.title}
          defaultSort={{ key: "due", down: tab === "done" }}
          columns={[
            {
              key: "title",
              header: "Title",
              sort: (a) => a.title,
              cell: (a) => (
                <CourseCell
                  code={a.courseCode}
                  name={a.title}
                  detail={`${a.weightPercent}% of the final result`}
                  href={`/dashboard/assignments/${a.id}`}
                />
              ),
            },
            {
              key: "course",
              header: "Subject",
              sort: (a) => a.courseCode,
              cell: (a) => a.courseName,
            },
            {
              key: "due",
              header: "Due",
              sort: (a) => new Date(a.dueAt).getTime(),
              cell: (a) => (
                <span className="block py-1 in-[table]:whitespace-nowrap">
                  {formatDateTime(a.dueAt)}
                  {tab === "todo" && (
                    <span className={isPastDue(a) ? "block text-ui text-danger" : "block text-ui text-muted"}>
                      {formatRelative(a.dueAt)}
                    </span>
                  )}
                </span>
              ),
            },
            {
              key: "work",
              header: tab === "todo" ? "Status" : "Your work",
              cell: (a) => {
                const state = workState(a);
                return <Badge tone={state.tone}>{state.text}</Badge>;
              },
            },
          ]}
          empty={
            tab === "todo" ? (
              <EmptyState title="Nothing to hand in">New assignments of your subjects show up here.</EmptyState>
            ) : (
              <EmptyState title="Nothing here yet">Work that you hand in moves here, with your marks.</EmptyState>
            )
          }
        />
      </Tabs>
    </>
  );
}
