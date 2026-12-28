"use client";

import { Award, CalendarClock, CircleCheck, FileText, GraduationCap, Megaphone, PencilLine, Presentation } from "lucide-react";
import { useMemo } from "react";
import LatestAnnouncements from "@/components/announcements/LatestAnnouncements";
import { CoverCard } from "@/components/courses/CoverCard";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { CourseCode, PartCell } from "@/components/ui/Cells";
import { Stats } from "@/components/ui/Stats";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { byDueDate, isDueWithin, isPastDue } from "@/lib/assignments";
import { dueEvents, termEvents } from "@/lib/calendar";
import { formatDateTime, formatRelative } from "@/lib/format";
import { count } from "@/lib/labels";
import { sum } from "@/lib/stats";
import type { Assignment, Enrollment, Offering, Teacher, Term } from "@/lib/types";
import { loadWaiting, toMarkIn } from "@/lib/work";
import { HomeCalendar } from "./HomeCalendar";
import { HomeHero, type QuickAction } from "./HomeHero";
import { HomeLayout } from "./HomeLayout";
import { HomePanel, HomeRow, HomeSection } from "./HomePanel";
import { type Step, Steps } from "./Steps";

const actions: QuickAction[] = [
  { href: "/dashboard/assignments", label: "Set work", icon: FileText, tone: "orange" },
  { href: "/dashboard/results", label: "Enter marks", icon: Award, tone: "violet" },
  { href: "/dashboard/announcements", label: "Post news", icon: Megaphone, tone: "rose" },
  { href: "/dashboard/students", label: "Students", icon: GraduationCap, tone: "blue" },
];

const loadTeacher = () => read<Teacher>("/api/teachers/me");
const loadTerms = () => read<Term[]>("/api/terms");
const loadOfferings = async () => {
  const offerings = await read<Offering[]>("/api/offerings");
  return offerings.filter((o) => o.status === "OPEN");
};

// Each student once, also when they take several of the courses
const loadStudentCount = async () => {
  const enrollments = await read<Enrollment[]>("/api/enrollments");
  return new Set(enrollments.map((e) => e.studentId)).size;
};

async function loadWork() {
  const [assignments, waiting] = await Promise.all([read<Assignment[]>("/api/assignments"), loadWaiting()]);

  return {
    assignments,
    toMark: toMarkIn(assignments, waiting),
    upcoming: assignments.filter((a) => a.status === "PUBLISHED" && !isPastDue(a)).sort(byDueDate),
  };
}

function firstSteps(courses: number, students: number, assignments: Assignment[], toMark: number): Step[] {
  const handedIn = sum(assignments, (a) => a.submissionCount ?? 0);

  return [
    { title: "Get your first course", detail: "An administrator chooses the courses that you teach.", done: courses > 0 },
    { title: "Have students in it", detail: "An administrator enrolls them.", done: students > 0 },
    { title: "Create an assignment", detail: "With a due date, marks and files.", done: assignments.length > 0, href: "/dashboard/assignments" },
    {
      title: "Publish it",
      detail: "Students see it from then on.",
      done: assignments.some((a) => a.status !== "DRAFT"),
      href: "/dashboard/assignments",
    },
    { title: "Receive the first answer", detail: "It shows up on this page.", done: handedIn > 0 },
    { title: "Give the first marks", detail: "The student gets a notification.", done: handedIn > toMark, href: "/dashboard/assignments" },
  ];
}

export function TeacherHome() {
  const teacher = useLoad(loadTeacher);
  const work = useLoad(loadWork);
  const offerings = useLoad(loadOfferings);
  const students = useLoad(loadStudentCount);
  const terms = useLoad(loadTerms);
  const waiting = work.data?.toMark.length;

  const events = useMemo(
    () => [...termEvents(terms.data ?? []), ...dueEvents(work.data?.assignments ?? [])],
    [terms.data, work.data]
  );

  return (
    <>
      <HomeHero name={teacher.data?.firstName} actions={actions}>
        {waiting === undefined
          ? "Your courses, and the work that waits for marks."
          : waiting > 0
            ? `${waiting === 1 ? "1 piece of work waits" : `${waiting} pieces of work wait`} for your marks.`
            : "Nothing waits for your marks."}
      </HomeHero>

      <HomeLayout
        stats={
          <Stats
            label="Your teaching in numbers"
            failed={Boolean(work.error || offerings.error || students.error)}
            items={[
              { icon: PencilLine, tone: "violet", label: "Wait for your marks", value: waiting, href: "/dashboard/assignments", warn: true },
              {
                icon: CalendarClock,
                tone: "orange",
                label: "Due within 7 days",
                value: work.data?.upcoming.filter((a) => isDueWithin(a, 7)).length,
                href: "/dashboard/assignments?status=PUBLISHED",
              },
              { icon: Presentation, tone: "teal", label: "Open courses", value: offerings.data?.length, href: "/dashboard/offerings?status=OPEN" },
              { icon: GraduationCap, tone: "blue", label: "Your students", value: students.data, href: "/dashboard/enrollments" },
            ]}
          />
        }
        main={
          <>
            {work.data && offerings.data && students.data !== null && (
              <Steps
                title="Your first steps"
                steps={firstSteps(offerings.data.length, students.data, work.data.assignments, work.data.toMark.length)}
                storageKey="steps-teacher"
              />
            )}

            <HomeSection
              title="Your courses"
              href="/dashboard/offerings"
              state={offerings}
              limit={4}
              rowKey={(o) => o.id}
              empty={{ title: "No open course yet", text: "An administrator chooses the courses that you teach. They show up here." }}
            >
              {(o) => (
                <CoverCard
                  href={`/dashboard/offerings/${o.id}`}
                  code={o.courseCode}
                  corner={o.termName}
                  title={o.courseName}
                  detail={o.batchName ? `Batch ${o.batchName}` : "All batches"}
                >
                  <span className="text-muted">{count(o.enrolledCount, "student")}</span>
                  <span className="text-muted">
                    {count(work.data?.toMark.filter((w) => w.assignment.offeringId === o.id).length ?? 0, "answer")} to mark
                  </span>
                </CoverCard>
              )}
            </HomeSection>

            <div className="grid items-start gap-6 lg:grid-cols-2 xl:max-2xl:grid-cols-1">
              <HomePanel
                title="To mark, oldest first"
                icon={PencilLine}
                tone="violet"
                state={{ ...work, data: work.data?.toMark ?? null }}
                limit={6}
                rowKey={(row) => row.id}
                empty={
                  <span className="flex items-center gap-3">
                    <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
                    Nothing to mark. Work that students hand in shows up here.
                  </span>
                }
              >
                {({ assignment, studentName, submittedAt, late }) => (
                  <HomeRow
                    href={`/dashboard/assignments/${assignment.id}`}
                    start={<Avatar name={studentName} />}
                    title={studentName}
                    detail={`${assignment.courseCode}, ${assignment.title}`}
                    end={
                      <>
                        <span className="block text-muted">{formatRelative(submittedAt)}</span>
                        {late && <Badge tone="warn">Late</Badge>}
                      </>
                    }
                  />
                )}
              </HomePanel>

              <HomePanel
                title="Next deadlines"
                icon={CalendarClock}
                tone="orange"
                action={<MoreLink href="/dashboard/assignments">See all</MoreLink>}
                state={{ ...work, data: work.data?.upcoming ?? null }}
                limit={5}
                rowKey={(a) => a.id}
                empty="No published assignment is due. Set some work, and its deadline shows up here and in the calendar."
              >
                {(a) => (
                  <HomeRow
                    href={`/dashboard/assignments/${a.id}`}
                    start={<CourseCode code={a.courseCode} />}
                    title={a.title}
                    detail={`${formatDateTime(a.dueAt)}, ${formatRelative(a.dueAt)}`}
                    end={
                      <PartCell
                        narrow
                        value={a.submissionCount ?? 0}
                        max={offerings.data?.find((o) => o.id === a.offeringId)?.enrolledCount ?? null}
                        label={`Handed in for ${a.title}`}
                      />
                    }
                  />
                )}
              </HomePanel>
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
