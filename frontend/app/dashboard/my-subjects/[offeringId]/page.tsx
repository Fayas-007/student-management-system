"use client";

import { Award, CircleCheck, FileText } from "lucide-react";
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
import { subjectPhoto } from "@/lib/photos";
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
      if (!mine) throw new Error("You are not in this subject.");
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
    <DetailPage what="subject" state={state} name={(d) => d.offering.courseCode}>
      {({ offering: o, course, grade, result, assignments, exams }) => (
        <>
          <PageHeader
            photo={subjectPhoto(o.courseName)}
            title={offeringLabel(o)}
            description={`${o.termName}, ${o.teacherName ?? "no teacher yet"}`}
          />
          <WithSide
            side={
              <Panel title="Details">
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
                <Panel title="About this subject">
                  <p className="p-4 text-sm leading-6 whitespace-pre-wrap break-words">{course.description}</p>
                </Panel>
              )}
              <HomePanel
                title="Assignments"
                state={{ data: assignments, error: "", reload: state.reload }}
                limit={50}
                rowKey={(a) => a.id}
                empty="No assignments in this subject yet."
              >
                {(a) => {
                  const work = workState(a);
                  return (
                    <HomeRow
                      start={<RowIcon icon={a.mySubmission ? CircleCheck : FileText} />}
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
                state={{ data: exams, error: "", reload: state.reload }}
                limit={50}
                rowKey={(e) => e.id}
                empty="No exams in this subject yet."
              >
                {(e) => (
                  <HomeRow
                    start={<RowIcon icon={Award} />}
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
