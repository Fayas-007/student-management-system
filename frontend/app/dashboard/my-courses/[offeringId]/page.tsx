"use client";

import { Award, BookOpen, CircleCheck, FileText, Info } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { HomePanel, HomeRow, RowIcon } from "@/components/home/HomePanel";
import { Badge } from "@/components/ui/Badge";
import { DetailPage, WithSide } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { byDueDate, workState } from "@/lib/assignments";
import { formatDate, formatDateTime } from "@/lib/format";
import { count, examKinds, offeringLabel } from "@/lib/labels";
import type { Assignment, Course, MyCourse, MyResults } from "@/lib/types";

export default function MyCoursePage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const state = useLoad(
    useCallback(async () => {
      const [courses, assignments, results] = await Promise.all([
        read<MyCourse[]>("/api/offerings/mine"),
        read<Assignment[]>("/api/assignments"),
        read<MyResults>("/api/results/mine"),
      ]);
      const mine = courses.find((c) => c.offering.id === Number(offeringId));
      if (!mine) throw new Error("You are not in this course.");
      const { offering } = mine;
      const course = await read<Course>(`/api/courses/${offering.courseId}`);

      return {
        offering,
        course,
        grade: mine.grade,
        result: results.results.find((r) => r.offeringId === offering.id),
        assignments: assignments.filter((a) => a.offeringId === offering.id).sort(byDueDate),
        exams: results.exams.filter((e) => e.courseCode === offering.courseCode && e.termName === offering.termName),
      };
    }, [offeringId])
  );

  return (
    <DetailPage what="course" state={state} name={(d) => d.offering.courseCode}>
      {({ offering: o, course, grade, result, assignments, exams }) => (
        <>
          <PageHeader
            code={o.courseCode}
            title={offeringLabel(o)}
            description={`${o.termName}, ${o.teacherName ?? "no teacher yet"}`}
          />
          <WithSide
            side={
              <Panel title="Details" icon={Info} tone="slate">
                <Details
                  items={[
                    ["Teacher", o.teacherName ?? "No teacher yet"],
                    ["Credits", o.credits],
                    ["Starts", o.startDate && formatDate(o.startDate)],
                    ["Ends", o.endDate && formatDate(o.endDate)],
                    ["Length", o.durationWeeks && count(o.durationWeeks, "week")],
                    [
                      "Final result",
                      grade ? (
                        <Badge tone="ok">{result ? `${grade}, ${result.totalPercent}%` : grade}</Badge>
                      ) : (
                        "Not published yet"
                      ),
                    ],
                  ]}
                />
              </Panel>
            }
          >
            <div className="space-y-6">
              {course.description && (
                <Panel title="About this course" icon={BookOpen}>
                  <p className="p-4 text-sm leading-6 whitespace-pre-wrap break-words">{course.description}</p>
                </Panel>
              )}
              <HomePanel
                title="Assignments"
                icon={FileText}
                tone="orange"
                state={{ data: assignments, error: "", reload: state.reload }}
                limit={50}
                rowKey={(a) => a.id}
                empty="No assignments in this course yet."
              >
                {(a) => {
                  const work = workState(a);
                  return (
                    <HomeRow
                      start={<RowIcon icon={a.mySubmission ? CircleCheck : FileText} tone={a.mySubmission ? "teal" : "orange"} />}
                      href={`/dashboard/assignments/${a.id}`}
                      title={a.title}
                      detail={`Due ${formatDateTime(a.dueAt)}, ${a.weightPercent}% of the final result`}
                      end={<Badge tone={work.tone}>{work.text}</Badge>}
                    />
                  );
                }}
              </HomePanel>
              <HomePanel
                title="Exams and quizzes"
                icon={Award}
                tone="violet"
                state={{ data: exams, error: "", reload: state.reload }}
                limit={50}
                rowKey={(e) => e.id}
                empty="No exams in this course yet."
              >
                {(e) => (
                  <HomeRow
                    start={<RowIcon icon={Award} tone="violet" />}
                    href="/dashboard/results"
                    title={e.title}
                    detail={[
                      examKinds[e.kind],
                      e.heldOn && formatDate(e.heldOn),
                      `${e.weightPercent}% of the final result`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    end={
                      e.marks === null ? (
                        <span className="text-muted">Not marked yet</span>
                      ) : (
                        <Badge tone="ok">{`${e.marks} / ${e.maxMarks}`}</Badge>
                      )
                    }
                  />
                )}
              </HomePanel>
            </div>
          </WithSide>
        </>
      )}
    </DetailPage>
  );
}
