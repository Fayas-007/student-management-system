"use client";

import { CircleCheck, Library } from "lucide-react";
import { useMemo } from "react";
import LatestAnnouncements from "@/components/announcements/LatestAnnouncements";
import { CourseCard } from "@/components/courses/CourseCard";
import { CourseCode } from "@/components/ui/Cells";
import { Figures } from "@/components/ui/Figures";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { byDueDate, isDueWithin, isPastDue, isToDo } from "@/lib/assignments";
import { type CalendarEvent, dueEvents, termEvents } from "@/lib/calendar";
import { cx } from "@/lib/cx";
import { isCurrent, withoutLeftovers } from "@/lib/courses";
import { formatDateTime, formatRelative } from "@/lib/format";
import { examKinds } from "@/lib/labels";
import { currentPrograms } from "@/lib/studies";
import type { Assignment, MyCourse, MyResults, Student, Term } from "@/lib/types";
import { HomeCalendar } from "./HomeCalendar";
import { HomeHero } from "./HomeHero";
import { HomeLayout } from "./HomeLayout";
import { HomePanel, HomeRow, HomeSection } from "./HomePanel";
import { type Step, Steps } from "./Steps";

const DAYS = 7;

const loadStudent = () => read<Student>("/api/students/me");
const loadAssignments = () => read<Assignment[]>("/api/assignments");
const loadCourses = () => read<MyCourse[]>("/api/offerings/mine").then(withoutLeftovers);
const loadResults = () => read<MyResults>("/api/results/mine");
const loadTerms = () => read<Term[]>("/api/terms");

function examEvents(exams: MyResults["exams"]): CalendarEvent[] {
  return exams.flatMap((e) =>
    e.heldOn
      ? [{ day: e.heldOn, title: e.title, detail: `${e.courseCode}, ${examKinds[e.kind].toLowerCase()}`, href: "/dashboard/results", tone: "violet" as const }]
      : []
  );
}

function firstSteps(student: Student, courses: MyCourse[], assignments: Assignment[], results: MyResults): Step[] {
  const mine = assignments.filter((a) => a.mySubmission);

  return [
    { title: "Get your account", detail: "", done: true },
    { title: "Get a batch", detail: "The office puts you in the group that you study with.", done: student.batchId !== null },
    { title: "Join your first subject", detail: "The office enrolls you. You can see all subjects now.", done: courses.length > 0, href: "/dashboard/subject-catalog" },
    { title: "Hand in your first work", detail: "Write a description, add links or files.", done: mine.length > 0, href: "/dashboard/assignments" },
    { title: "Get your first marks", detail: "You get a notification when a teacher marks your work.", done: mine.some((a) => a.mySubmission?.status === "GRADED") },
    { title: "See your first final result", detail: "Then your GPA shows up here too.", done: results.results.length > 0, href: "/dashboard/results" },
  ];
}

export function StudentHome() {
  const student = useLoad(loadStudent);
  const assignments = useLoad(loadAssignments);
  const courses = useLoad(loadCourses);
  const results = useLoad(loadResults);
  const terms = useLoad(loadTerms);

  const all = assignments.data;
  const toDo = all?.filter((a) => isToDo(a)).sort(byDueDate) ?? null;
  const due = toDo?.filter((a) => isDueWithin(a, DAYS)) ?? null;
  const marked = all?.filter((a) => a.mySubmission?.status === "GRADED");
  const current = courses.data?.filter(isCurrent) ?? null;

  const studies = student.data && currentPrograms(student.data).flatMap((p) => p.programName ?? []).join(" and ");

  const events = useMemo(
    () => [...termEvents(terms.data ?? []), ...dueEvents(all ?? []), ...examEvents(results.data?.exams ?? [])],
    [terms.data, all, results.data]
  );

  return (
    <>
      <HomeHero photo="books" name={student.data?.firstName} about={studies && `Your program: ${studies}`} href={due?.length ? "/dashboard/assignments" : undefined}>
        {!due
          ? "Your deadlines, subjects and marks."
          : due.length === 0
            ? `Nothing to hand in during the next ${DAYS} days.`
            : `${due.length === 1 ? "1 assignment is" : `${due.length} assignments are`} due in the next ${DAYS} days.`}
      </HomeHero>

      <HomeLayout
        stats={
          <Figures
            label="Your studies in numbers"
            failed={Boolean(assignments.error || courses.error || results.error)}
            items={[
              { label: "To hand in", value: toDo?.length, href: "/dashboard/assignments" },
              { label: "Subjects this semester", value: current?.length, href: "/dashboard/my-subjects" },
              { label: "Work with marks", value: marked?.length, href: "/dashboard/assignments" },
              {
                label: "GPA",
                value: results.data && (results.data.gpa === null ? "Not yet" : results.data.gpa.toFixed(2)),
                href: "/dashboard/results",
              },
            ]}
          />
        }
        main={
          <>
            {student.data && courses.data && all && results.data && (
              <Steps
                title="Your first steps"
                steps={firstSteps(student.data, courses.data, all, results.data)}
                storageKey="steps-student"
              />
            )}

            <HomePanel
              title="To hand in"
              alert={toDo?.some((a) => isPastDue(a) || isDueWithin(a, 2))}
              action={<MoreLink href="/dashboard/assignments">All assignments</MoreLink>}
              state={{ ...assignments, data: toDo }}
              limit={5}
              rowKey={(a) => a.id}
              empty={
                <span className="flex items-center gap-3">
                  <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
                  Nothing to hand in. New assignments show up here and in the calendar.
                </span>
              }
            >
              {(a) => (
                <HomeRow
                  href={`/dashboard/assignments/${a.id}`}
                  start={<CourseCode code={a.courseCode} />}
                  title={a.title}
                  detail={a.courseName}
                  end={
                    <>
                      <span className="block">{formatDateTime(a.dueAt)}</span>
                      <span className={cx(
                          "block",
                          isPastDue(a) ? "font-medium text-danger" : isDueWithin(a, 2) ? "font-medium text-warn" : "text-muted"
                        )}>
                        {formatRelative(a.dueAt)}
                      </span>
                    </>
                  }
                />
              )}
            </HomePanel>

            <HomeSection
              title="Your subjects this semester"
              href="/dashboard/my-subjects"
              state={{ ...courses, data: current }}
              limit={6}
              rowKey={(c) => c.offering.id}
              empty={{ title: "No subject at the moment", text: "The office enrolls you in your subjects. Until then you can look at all subjects.", href: "/dashboard/subject-catalog", link: "Open the subject catalog", icon: Library }}
            >
              {(c) => <CourseCard course={c} assignments={all ?? []} />}
            </HomeSection>
          </>
        }
        side={
          <>
            <HomeCalendar events={events} loading={!assignments.data && !assignments.error} />
            <LatestAnnouncements />
          </>
        }
      />
    </>
  );
}
