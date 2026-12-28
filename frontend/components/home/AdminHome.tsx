"use client";

import {
  CalendarClock,
  CircleCheck,
  ClipboardList,
  GraduationCap,
  Layers,
  Megaphone,
  Presentation,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useMemo } from "react";
import LatestAnnouncements from "@/components/announcements/LatestAnnouncements";
import { Avatar } from "@/components/ui/Avatar";
import { CourseCode, PartCell } from "@/components/ui/Cells";
import { Panel } from "@/components/ui/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { batchEvents, dueEvents, termEvents } from "@/lib/calendar";
import { cx } from "@/lib/cx";
import { formatDate, formatRelative, today } from "@/lib/format";
import { batchLabel, count, fullName, offeringLabel, roleLabels } from "@/lib/labels";
import { isSoon, loadStats, offeringNumbers } from "@/lib/stats";
import { type AreaTone, dot } from "@/lib/tones";
import type { Assignment, Batch, Offering, Term, User } from "@/lib/types";
import { HomeCalendar } from "./HomeCalendar";
import { HomeHero, type QuickAction } from "./HomeHero";
import { HomeLayout } from "./HomeLayout";
import { HomePanel, HomeRow, RowIcon } from "./HomePanel";
import { type Step, Steps } from "./Steps";

const ENDING_DAYS = 60;

const actions: QuickAction[] = [
  { href: "/dashboard/people", label: "Add a person", icon: UserPlus, tone: "blue" },
  { href: "/dashboard/offerings", label: "Offer a course", icon: Presentation, tone: "teal" },
  { href: "/dashboard/enrollments", label: "Enroll", icon: ClipboardList, tone: "violet" },
  { href: "/dashboard/announcements", label: "Post news", icon: Megaphone, tone: "rose" },
];

async function loadHome() {
  const [stats, newest, terms, batches, offerings, assignments] =
    await Promise.all([
      loadStats(),
      read<{ items: User[] }>("/api/users?page=0&size=3&sort=createdAt&dir=desc"),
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
    newest: newest.items,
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
    { title: "Set the current term", detail: "New course offerings start with it.", done: d.terms.some((t) => t.current && t.endDate >= today()), href: "/dashboard/terms" },
    { title: "Add your courses", detail: "The subjects, with their credits.", done: d.courses > 0, href: "/dashboard/courses" },
    { title: "Add a teacher", detail: "Teachers set work and give marks.", done: d.teachers > 0, href: "/dashboard/people?role=TEACHER" },
    { title: "Make a batch", detail: "Students who start a program together.", done: d.batches.length > 0, href: "/dashboard/batches" },
    { title: "Offer a course", detail: "Choose the term, the teacher and the batch.", done: d.offerings.length > 0, href: "/dashboard/offerings" },
    { title: "Enroll students", detail: "One by one, or a whole batch at once.", done: d.enrollments > 0, href: "/dashboard/enrollments" },
  ];
}

type Todo = { key: string; tone: "warn" | "slate"; icon: typeof UserX; title: string; detail: string; href: string };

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
      href: `/dashboard/offerings/${o.id}`,
    })),
    ...(d.noBatch > 0
      ? [
          {
            key: "batch",
            tone: "warn" as const,
            icon: Layers,
            title: `${count(d.noBatch, "student has", "students have")} no batch`,
            detail: "Choose them in the list and move them together.",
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
      href: `/dashboard/offerings/${o.id}`,
    })),
    ...ending.map((b) => ({
      key: `ending-${b.id}`,
      tone: "slate" as const,
      icon: CalendarClock,
      title: `Batch ${batchLabel(b)} ends ${formatRelative(b.expectedEndDate!)}`,
      detail: `${formatDate(b.expectedEndDate!)}, ${count(b.studentCount, "student")}`,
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
      <HomeHero photo="readingRoom" actions={actions}>
        {!list
          ? "What needs your attention today, and the numbers of the institute."
          : list.length === 0
            ? "Everything is in order. Nothing waits for you."
            : `${count(list.length, "thing needs", "things need")} your attention.`}
      </HomeHero>

      <HomeLayout
        stats={
          <Stats
            label="The institute in numbers"
            failed={Boolean(error)}
            items={[
              { icon: GraduationCap, tone: "blue", label: "Students", value: data?.students, href: "/dashboard/students" },
              { icon: Users, tone: "violet", label: "Teachers", value: data?.teachers, href: "/dashboard/people?role=TEACHER" },
              { icon: Presentation, tone: "teal", label: "Open courses", value: numbers?.open, href: "/dashboard/offerings?status=OPEN" },
              { icon: ClipboardList, tone: "orange", label: "Enrollments", value: data?.enrollments, href: "/dashboard/enrollments" },
            ]}
          />
        }
        main={
          <>
            {data && <Steps title="Set up your institute" steps={setupSteps(data)} storageKey="steps-admin" />}

            <HomePanel
              title="Needs attention"
              icon={CalendarClock}
              tone="orange"
              state={{ ...state, data: list }}
              limit={5}
              rowKey={(t) => t.key}
              empty={
                <span className="flex items-center gap-3">
                  <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />
                  Everything is in order. Problems show up here, such as a course with no teacher.
                </span>
              }
            >
              {(t) => (
                <HomeRow
                  href={t.href}
                  start={<RowIcon icon={t.icon} warn={t.tone === "warn"} />}
                  title={t.title}
                  detail={t.detail}
                />
              )}
            </HomePanel>

            <div className="grid items-start gap-6 @2xl:grid-cols-2">
              <Panel title="People" icon={Users} tone="blue" action={<MoreLink href="/dashboard/people">See all</MoreLink>}>
                {!data ? <Loading error={error} reload={reload} /> : <PeopleRing data={data} />}
              </Panel>

              <HomePanel
                title="New accounts"
                icon={UserPlus}
                tone="violet"
                state={{ ...state, data: data?.newest ?? null }}
                rowKey={(u) => u.id}
                empty="Nobody yet."
              >
                {(u) => {
                  const name = fullName(u) || u.email;
                  return (
                    <HomeRow
                      href={`/dashboard/people?search=${encodeURIComponent(u.email)}`}
                      start={<Avatar name={name} />}
                      title={name}
                      detail={roleLabels[u.role]}
                      end={<span className="text-muted">{formatDate(u.createdAt)}</span>}
                    />
                  );
                }}
              </HomePanel>
            </div>

            <HomePanel
              title="Open courses"
              icon={Presentation}
              tone="teal"
              action={<MoreLink href="/dashboard/offerings?status=OPEN">See all</MoreLink>}
              state={{ ...state, data: data?.offerings.filter((o) => o.status === "OPEN") ?? null }}
              limit={5}
              rowKey={(o) => o.id}
              empty="No course runs at the moment. Offer one, and its students and places show up here."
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
            <HomeCalendar events={events} />
            <LatestAnnouncements />
          </>
        }
      />
    </>
  );
}

function Loading({ error, reload }: { error: string; reload: () => void }) {
  if (error) return <ErrorState title="This could not be loaded" message={error} onRetry={reload} />;
  return (
    <div className="p-4">
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

function PeopleRing({ data }: { data: Data }) {
  const parts: { label: string; value: number; tone: AreaTone; href: string }[] = [
    { label: "Students", value: data.students, tone: "blue", href: "STUDENT" },
    { label: "Teachers", value: data.teachers, tone: "violet", href: "TEACHER" },
    { label: "Administrators", value: data.admins, tone: "orange", href: "ADMIN" },
  ];
  const all = data.students + data.teachers + data.admins;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 p-4">
      <Ring size={128} max={all} parts={parts}>
        <span className="text-2xl leading-7 font-semibold tabular-nums">{all}</span>
        <span className="text-xs text-muted">{all === 1 ? "account" : "accounts"}</span>
      </Ring>
      <ul className="min-w-40 flex-1 text-sm">
        {parts.map((p) => (
          <li key={p.label}>
            <MoreLink
              href={`/dashboard/people?role=${p.href}`}
              className="min-h-10 w-full gap-2.5 font-normal text-ink hover:text-ink"
            >
              <span aria-hidden className={cx("size-2.5 rounded-full", dot[p.tone])} />
              <span className="flex-1">{p.label}</span>
              <span className="font-semibold tabular-nums">{p.value}</span>
            </MoreLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
