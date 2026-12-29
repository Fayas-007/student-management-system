"use client";

import {
  CalendarClock,
  CircleCheck,
  GraduationCap,
  Layers,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useMemo } from "react";
import LatestAnnouncements from "@/components/announcements/LatestAnnouncements";
import { CourseCode, PartCell } from "@/components/ui/Cells";
import { Figures } from "@/components/ui/Figures";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { batchEvents, dueEvents, termEvents } from "@/lib/calendar";
import { formatDate, formatRelative, today } from "@/lib/format";
import { batchLabel, count, offeringLabel } from "@/lib/labels";
import { isSoon, loadStats, offeringNumbers } from "@/lib/stats";
import type { Assignment, Batch, Offering, Term } from "@/lib/types";
import { HomeCalendar } from "./HomeCalendar";
import { HomeHero } from "./HomeHero";
import { HomeLayout } from "./HomeLayout";
import { HomePanel, HomeRow, RowIcon } from "./HomePanel";
import { type Step, Steps } from "./Steps";

const ENDING_DAYS = 60;

async function loadHome() {
  const [stats, terms, batches, offerings, assignments] =
    await Promise.all([
      loadStats(),
      read<Term[]>("/api/terms"),
      read<Batch[]>("/api/batches"),
      read<Offering[]>("/api/offerings"),
      read<Assignment[]>("/api/assignments"),
    ]);

  return {
    ...stats,
    students: stats.approvedStudents,
    waiting: stats.waitingAccounts,
    noBatch: stats.studentsWithoutBatch,
    noProgram: stats.studentsWithoutProgram,
    terms,
    batches,
    offerings,
    assignments,
  };
}

type Data = Awaited<ReturnType<typeof loadHome>>;

function setupSteps(d: Data): Step[] {
  return [
    { title: "Add your departments", detail: "For example Computing or Business.", done: d.departments > 0, href: "/dashboard/departments" },
    { title: "Add a program", detail: "What students study for, such as an HND.", done: d.programs > 0, href: "/dashboard/programs" },
    { title: "Set the current term", detail: "New subject offerings start with it.", done: d.terms.some((t) => t.current && t.endDate >= today()), href: "/dashboard/terms" },
    { title: "Add your subjects", detail: "The subjects, with their credits.", done: d.courses > 0, href: "/dashboard/subjects" },
    { title: "Add a teacher", detail: "Teachers set work and give marks.", done: d.teachers > 0, href: "/dashboard/people?role=TEACHER" },
    { title: "Make a batch", detail: "Students who start a program together.", done: d.batches.length > 0, href: "/dashboard/batches" },
    { title: "Offer a subject", detail: "Choose the term, the teacher and the batch.", done: d.offerings.length > 0, href: "/dashboard/offerings" },
    { title: "Enroll students", detail: "One by one, or a whole batch at once.", done: d.enrollments > 0, href: "/dashboard/enrollments" },
  ];
}

type Todo = { key: string; tone: "warn" | "slate"; icon: typeof UserX; title: string; detail: string; action: string; href: string };

function todos(d: Data): Todo[] {
  const noTeacher = d.offerings.filter((o) => o.status === "OPEN" && o.teacherId === null);
  const empty = d.offerings.filter((o) => o.status === "OPEN" && o.enrolledCount === 0);
  const ending = d.batches.filter((b) => b.status === "ACTIVE" && isSoon(b.expectedEndDate, ENDING_DAYS));

  return [
    ...(d.waiting > 0
      ? [
          {
            key: "waiting",
            tone: "warn" as const,
            icon: UserPlus,
            title: `${count(d.waiting, "new account waits", "new accounts wait")} for approval`,
            detail: "Check who it is, then let them in or refuse.",
            action: "Check accounts",
            href: "/dashboard/people?state=waiting",
          },
        ]
      : []),
    ...noTeacher.map((o) => ({
      key: `teacher-${o.id}`,
      tone: "warn" as const,
      icon: UserX,
      title: `${offeringLabel(o)} has no teacher`,
      detail: `${o.termName}, ${count(o.enrolledCount, "student")}`,
      action: "Choose a teacher",
      href: `/dashboard/offerings/${o.id}`,
    })),
    ...(d.noProgram > 0
      ? [
          {
            key: "program",
            tone: "warn" as const,
            icon: GraduationCap,
            title: `${count(d.noProgram, "student follows", "students follow")} no program`,
            detail: "Every student studies for something. Choose it in the account.",
            action: "Show students",
            href: "/dashboard/students?program=none",
          },
        ]
      : []),
    // Without a program there is no batch either.
    ...(d.noBatch > d.noProgram
      ? [
          {
            key: "batch",
            tone: "warn" as const,
            icon: Layers,
            title: `${count(d.noBatch, "student has", "students have")} no batch`,
            detail: "Choose them in the list and move them together.",
            action: "Show students",
            href: "/dashboard/students?batch=none",
          },
        ]
      : []),
    ...empty.map((o) => ({
      key: `empty-${o.id}`,
      tone: "slate" as const,
      icon: Users,
      title: `${offeringLabel(o)} has no students`,
      detail: `${o.termName}. Enroll a batch or single students.`,
      action: "Enroll students",
      href: `/dashboard/offerings/${o.id}`,
    })),
    ...ending.map((b) => ({
      key: `ending-${b.id}`,
      tone: "slate" as const,
      icon: CalendarClock,
      title: `Batch ${batchLabel(b)} ends ${formatRelative(b.expectedEndDate!)}`,
      detail: `${formatDate(b.expectedEndDate!)}, ${count(b.studentCount, "student")}`,
      action: "Open batch",
      href: `/dashboard/batches/${b.id}`,
    })),
  ];
}

export function AdminHome() {
  const { data, error, reload } = useLoad(loadHome);
  const state = { error, reload };
  const list = useMemo(() => data && todos(data), [data]);
  const numbers = data && offeringNumbers(data.offerings);
  const events = useMemo(
    () =>
      data
        ? [...termEvents(data.terms, "/dashboard/terms"), ...batchEvents(data.batches), ...dueEvents(data.assignments)]
        : [],
    [data]
  );

  return (
    <>
      <HomeHero photo="readingRoom" name="Admin">
        {!list
          ? "What needs your attention today, and the numbers of the institute."
          : list.length === 0
            ? "Everything is in order. Nothing waits for you."
            : `${count(list.length, "thing needs", "things need")} your attention.`}
      </HomeHero>

      <HomeLayout
        stats={
          <Figures
            label="The institute in numbers"
            failed={Boolean(error)}
            items={[
              { label: "Students", value: data?.students, href: "/dashboard/students" },
              { label: "Teachers", value: data?.teachers, href: "/dashboard/people?role=TEACHER" },
              { label: "Open subjects", value: numbers?.open, href: "/dashboard/offerings?status=OPEN" },
              { label: "Enrollments", value: data?.enrollments, href: "/dashboard/enrollments" },
            ]}
          />
        }
        main={
          <>
            {data && <Steps title="Set up your institute" steps={setupSteps(data)} storageKey="steps-admin" />}

            <HomePanel
              title="Needs attention"
              alert
              state={{ ...state, data: list }}
              limit={5}
              rowKey={(t) => t.key}
              empty={
                <span className="flex items-center gap-3">
                  <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
                  Everything is in order. Problems show up here, such as a subject with no teacher.
                </span>
              }
            >
              {(t) => (
                <HomeRow
                  href={t.href}
                  start={<RowIcon icon={t.icon} warn={t.tone === "warn"} />}
                  title={t.title}
                  detail={t.detail}
                  end={
                    <span className="inline-flex h-8 items-center rounded-control border border-gold-strong px-3 font-medium text-ink transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-on-gold">
                      {t.action}
                    </span>
                  }
                />
              )}
            </HomePanel>

            <HomePanel
              title="Open subjects"
              action={<MoreLink href="/dashboard/offerings?status=OPEN">See all</MoreLink>}
              state={{ ...state, data: data?.offerings.filter((o) => o.status === "OPEN") ?? null }}
              limit={5}
              rowKey={(o) => o.id}
              empty="No subject runs at the moment. Offer one, and its students and places show up here."
            >
              {(o) => (
                <HomeRow
                  href={`/dashboard/offerings/${o.id}`}
                  start={<CourseCode code={o.courseCode} />}
                  title={o.courseName}
                  detail={`${o.termName}, ${o.teacherName ?? "no teacher"}`}
                  end={<PartCell narrow value={o.enrolledCount} max={o.capacity} label={`Places taken in ${o.courseCode}`} />}
                />
              )}
            </HomePanel>
          </>
        }
        side={
          <>
            <HomeCalendar events={events} loading={!data && !error} />
            <LatestAnnouncements />
          </>
        }
      />
    </>
  );
}
