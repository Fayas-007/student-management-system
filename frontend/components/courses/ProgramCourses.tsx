import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { CourseCode } from "@/components/ui/Cells";
import { isCurrent } from "@/lib/courses";
import { cx } from "@/lib/cx";
import { count } from "@/lib/labels";
import { type Curriculum, programDetail, programParts } from "@/lib/studies";
import type { Assignment, MyCourse } from "@/lib/types";
import { CourseCard } from "./CourseCard";

export const newestFirst = (a: MyCourse, b: MyCourse) =>
  (b.offering.startDate ?? "").localeCompare(a.offering.startDate ?? "") || a.offering.courseName.localeCompare(b.offering.courseName);

// A program that the student follows now, in one frame, with all its subjects inside: this semester, past, and still to
// come. Without a curriculum: subjects that belong to no program.
export function ProgramCourses({
  curriculum,
  courses,
  assignments,
  first,
  only,
}: {
  curriculum: Curriculum | null;
  courses: MyCourse[];
  assignments: Assignment[];
  // At the top of the page
  first: boolean;
  // The only group on the page
  only: boolean;
}) {
  const now = courses.filter(isCurrent).sort(newestFirst);
  const past = courses.filter((c) => !isCurrent(c)).sort(newestFirst);
  const { later, ...numbers } = programParts(curriculum, courses);
  const terms = [...new Set(now.map((c) => c.offering.termName))].join(" and ");

  const parts: Part[] = [
    { label: "past", value: numbers.past, bar: "bg-on-deep" },
    { label: "this semester", value: numbers.now, bar: "bg-gold" },
    { label: "still to come", value: later.length, bar: "bg-on-deep/25" },
  ];

  return (
    <section className="animate-rise overflow-hidden rounded-panel border border-line bg-surface">
      {curriculum ? (
        <header className="flex flex-wrap items-center justify-between gap-x-12 gap-y-6 bg-deep px-6 py-6 text-on-deep max-md:px-4 max-md:py-5">
          <div className="min-w-0 flex-1 basis-72">
            <p className="text-sm font-medium text-gold">You are studying</p>
            <h2 className="mt-1 text-3xl leading-tight font-bold tracking-tight break-words max-md:text-2xl">{curriculum.program.programName}</h2>
            <p className="mt-1 text-sm text-on-deep-muted">{programDetail(curriculum.program)}</p>
          </div>
          <Overview parts={parts} />
        </header>
      ) : (
        <header className="border-b border-line px-6 py-5 max-md:px-4">
          {/* The only group: the student has no program. */}
          <h2 className="text-2xl font-bold tracking-tight">{only ? "Your subjects" : "Other subjects"}</h2>
          <p className="mt-0.5 text-sm text-muted">
            {only ? "You are not in a program yet. The office chooses it for you." : "These are not part of your program."}
          </p>
        </header>
      )}

      <div className="space-y-8 p-6 max-md:p-4">
        {now.length > 0 && (
          <div>
            <Heading title="This semester" detail={terms} />
            <div data-cascade className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
              {now.map((c) => (
                <CourseCard key={c.offering.id} course={c} assignments={assignments} first={first} />
              ))}
            </div>
          </div>
        )}
        {now.length === 0 && <p className="text-sm text-muted">You have no subject this semester. The office enrolls you in your subjects.</p>}

        {(past.length > 0 || later.length > 0) && (
          <div className={cx("grid gap-x-10 gap-y-8", past.length > 0 && later.length > 0 && "@3xl:grid-cols-2")}>
            {past.length > 0 && (
              <List title="Past subjects" detail="Their semester is over">
                <PastRows courses={past} />
              </List>
            )}
            {later.length > 0 && (
              <List title="Still to come" detail="You do not have to do anything yet">
                {later.map((c) => (
                  <li key={c.courseId} className="flex min-h-15 items-center gap-4 px-4 py-2.5">
                    <Row code={c.courseCode} name={c.courseName} detail={`Semester ${c.semester}${c.core ? "" : ", optional"}`} />
                  </li>
                ))}
              </List>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// Subjects of an earlier semester, each with its grade
export function PastRows({ courses }: { courses: MyCourse[] }) {
  return courses.map(({ offering: o, grade }) => (
    <li key={o.id}>
      <Link
        href={`/dashboard/my-subjects/${o.id}`}
        className="group row-mark flex min-h-15 items-center gap-4 px-4 py-2.5 -outline-offset-2 transition-colors hover:bg-wash"
      >
        <Row code={o.courseCode} name={o.courseName} detail={o.termName} />
        {grade ? (
          <span className="flex shrink-0 items-center gap-2">
            <span className="text-ui text-muted max-md:sr-only">Grade</span>
            <Badge tone="ok">{grade}</Badge>
          </span>
        ) : (
          <span className="shrink-0 text-ui text-muted">No grade yet</span>
        )}
      </Link>
    </li>
  ));
}

type Part = { label: string; value: number; bar: string };

// One small bar for each subject of the program: past, this semester, still to come.
function Overview({ parts }: { parts: Part[] }) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((sum, p) => sum + p.value, 0);
  if (total === 0) return null;

  return (
    <div className="w-md max-w-full">
      <p className="text-base font-semibold">{count(total, "subject")} in this program</p>
      <div aria-hidden className="mt-3 flex gap-1">
        {shown.flatMap((p) => Array.from({ length: p.value }, (_, i) => <span key={p.label + i} className={cx("h-2.5 flex-1 rounded-full", p.bar)} />))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {shown.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden className={cx("size-2.5 rounded-full", p.bar)} />
            {p.value} {p.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Heading({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      {detail && <p className="text-sm text-muted">{detail}</p>}
    </div>
  );
}

function List({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <Heading title={title} detail={detail} />
      <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line text-sm">{children}</ul>
    </div>
  );
}

function Row({ code, name, detail }: { code: string; name: string; detail: string }) {
  return (
    <>
      <CourseCode code={code} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium break-words group-hover:text-accent">{name}</span>
        <span className="block text-ui text-muted">{detail}</span>
      </span>
    </>
  );
}
