"use client";

import { Award, BookOpen, CalendarClock, CircleCheck, FileText, Library, Megaphone } from "lucide-react";
import { useMemo } from "react";
import LatestAnnouncements from "@/components/announcements/LatestAnnouncements";
import { CourseCard } from "@/components/courses/CourseCard";
import { Badge } from "@/components/ui/Badge";
import { CourseCode } from "@/components/ui/Cells";
import { Panel } from "@/components/ui/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { byDueDate, isDueWithin, isPastDue, isToDo } from "@/lib/assignments";
import { type CalendarEvent, dueEvents, termEvents } from "@/lib/calendar";
import { cx } from "@/lib/cx";
import { isCurrent } from "@/lib/courses";
import { formatDateTime, formatRelative } from "@/lib/format";
import { count, examKinds } from "@/lib/labels";
import type { Assignment, MyCourse, MyResults, Student, Term } from "@/lib/types";
import { HomeCalendar } from "./HomeCalendar";
import { HomeHero, type QuickAction } from "./HomeHero";
import { HomeLayout } from "./HomeLayout";
import { HomePanel, HomeRow, HomeSection } from "./HomePanel";
import { type Step, Steps } from "./Steps";

const DAYS = 7;

const actions: QuickAction[] = [
  { href: "/dashboard/assignments", label: "Hand in work", icon: FileText, tone: "orange" },
  { href: "/dashboard/my-courses", label: "My courses", icon: BookOpen, tone: "teal" },
  { href: "/dashboard/results", label: "My results", icon: Award, tone: "violet" },
  { href: "/dashboard/announcements", label: "News", icon: Megaphone, tone: "rose" },
];

const loadStudent = () => read<Student>("/api/students/me");
const loadAssignments = () => read<Assignment[]>("/api/assignments");
const loadCourses = () => read<MyCourse[]>("/api/offerings/mine");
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
    { title: "Create your account", detail: "", done: true },
    { title: "Get a batch", detail: "The office puts you in the group that you study with.", done: student.batchId !== null },
    { title: "Join your first course", detail: "The office enrolls you. You can see all courses now.", done: courses.length > 0, href: "/dashboard/course-catalog" },
    { title: "Hand in your first work", detail: "Write an answer or add files.", done: mine.length > 0, href: "/dashboard/assignments" },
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
  const marked =
    all
      ?.filter((a) => a.mySubmission?.status === "GRADED")
      .sort((a, b) => (b.mySubmission?.gradedAt ?? "").localeCompare(a.mySubmission?.gradedAt ?? "")) ?? null;
  const current = courses.data?.filter(isCurrent) ?? null;

  const events = useMemo(
    () => [...termEvents(terms.data ?? []), ...dueEvents(all ?? []), ...examEvents(results.data?.exams ?? [])],
    [terms.data, all, results.data]
  );

  return (
    <>
      <HomeHero photo="books" name={student.data?.firstName} actions={actions}>
        {!due
          ? "Your deadlines, courses and marks."
          : due.length === 0
            ? `Nothing to hand in during the next ${DAYS} days.`
            : `${due.length === 1 ? "1 assignment is" : `${due.length} assignments are`} due in the next ${DAYS} days.`}
      </HomeHero>

      <HomeLayout
        stats={
          <Stats
            label="Your studies in numbers"
            failed={Boolean(assignments.error || courses.error || results.error)}
            items={[
              { icon: FileText, tone: "orange", label: "To hand in", value: toDo?.length, href: "/dashboard/assignments" },
              { icon: BookOpen, tone: "teal", label: "Courses now", value: current?.length, href: "/dashboard/my-courses" },
              { icon: CircleCheck, tone: "blue", label: "Work with marks", value: marked?.length, href: "/dashboard/assignments" },
              {
                icon: Award,
                tone: "violet",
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
              icon={CalendarClock}
              tone="orange"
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
              title="Your courses"
              href="/dashboard/my-courses"
              state={{ ...courses, data: current }}
              limit={6}
              rowKey={(c) => c.offering.id}
              empty={{ title: "No course at the moment", text: "The office enrolls you in your courses. Until then you can look at all courses.", href: "/dashboard/course-catalog", link: "Open the course catalog", icon: Library }}
            >
              {(c) => <CourseCard course={c} assignments={all ?? []} />}
            </HomeSection>

            <div className="grid items-start gap-6 @2xl:grid-cols-2">
              <HomePanel
                title="Latest marks"
                icon={CircleCheck}
                tone="blue"
                state={{ ...assignments, data: marked?.slice(0, 4) ?? null }}
                rowKey={(a) => a.id}
                empty="No marks yet. They show up here when a teacher marks your work."
              >
                {(a) => (
                  <HomeRow
                    href={`/dashboard/assignments/${a.id}`}
                    title={a.title}
                    detail={<span className="line-clamp-2">{a.mySubmission?.feedback || `${a.courseCode} ${a.courseName}`}</span>}
                    end={<Badge tone="ok">{`${a.mySubmission?.marks} / ${a.maxMarks}`}</Badge>}
                  />
                )}
              </HomePanel>

              <Panel title="GPA" icon={Award} tone="violet" action={<MoreLink href="/dashboard/results">Results</MoreLink>}>
                {results.data ? (
                  <Gpa results={results.data} />
                ) : results.error ? (
                  <ErrorState title="Your GPA could not be loaded" message={results.error} onRetry={results.reload} />
                ) : (
                  <div className="p-4">
                    <Skeleton className="h-28 w-full" />
                  </div>
                )}
              </Panel>
            </div>
          </>
        }
        side={
          <>
            <HomeCalendar events={events} />
            <LatestAnnouncements />
          </>
        }
      />
    </>
  );
}

function Gpa({ results: { gpa, gpaCredits, results } }: { results: MyResults }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 p-4">
      <Ring size={112} max={4} parts={[{ value: gpa ?? 0, tone: "violet" }]}>
        {gpa === null ? (
          <span className="text-sm text-muted">Not yet</span>
        ) : (
          <>
            <span className="text-xl font-semibold tabular-nums">{gpa.toFixed(2)}</span>
            <span className="text-xs text-muted">of 4.00</span>
          </>
        )}
      </Ring>
      <div className="min-w-40 flex-1 text-sm">
        {gpa === null ? (
          <p className="text-muted">Your GPA starts with your first published result.</p>
        ) : (
          <>
            <p className="mb-2 text-muted">
              From {count(results.length, "result")}, {count(gpaCredits, "credit")}
            </p>
            <ul className="space-y-1.5">
              {results.slice(0, 3).map((r) => (
                <li key={r.offeringId} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {r.courseCode} {r.courseName}
                  </span>
                  <Badge tone={r.gradePoints ? "ok" : "danger"}>{r.grade}</Badge>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
