"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { ChangePasswordSheet } from "@/components/shell/ChangePasswordSheet";
import { StudyList } from "@/components/students/StudyList";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { DetailPage } from "@/components/ui/DetailPage";
import { Panel } from "@/components/ui/PageHeader";
import { Photo } from "@/components/ui/Photo";
import { PhotoBand } from "@/components/ui/PhotoBand";
import { ShowMore, useShowMore } from "@/components/ui/ShowMore";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { fullName, roleLabels } from "@/lib/labels";
import { subjectPhoto } from "@/lib/photos";
import { currentPrograms } from "@/lib/studies";
import type { MyCourse, MyResults, Offering, Student, Teacher } from "@/lib/types";

type Profile = {
  name: string;
  email: string;
  // One line under the name
  about: string;
  facts: [string, string | null][];
  numbers: [string, string | number][];
  courses: Offering[];
  // Only a student has studies
  student?: Student;
};

const newestFirst = (a: Offering, b: Offering) => (b.startDate ?? "").localeCompare(a.startDate ?? "");

async function loadProfile(teacher: boolean): Promise<Profile> {
  if (teacher) {
    const [t, offerings] = await Promise.all([
      read<Teacher>("/api/teachers/me"),
      read<Offering[]>("/api/offerings"),
    ]);
    const open = offerings.filter((o) => o.status === "OPEN");

    return {
      name: fullName(t),
      email: t.email,
      about: [t.jobTitle, t.departmentName].filter(Boolean).join(", "),
      facts: [
        ["Email", t.email],
        ["Phone", t.phone],
        ["Department", t.departmentName],
        ["Job title", t.jobTitle],
      ],
      numbers: [
        ["Open subjects", open.length],
        ["Subjects in all", offerings.length],
      ],
      courses: offerings.toSorted(newestFirst),
    };
  }

  const [s, mine, results] = await Promise.all([
    read<Student>("/api/students/me"),
    read<MyCourse[]>("/api/offerings/mine"),
    read<MyResults>("/api/results/mine"),
  ]);

  return {
    name: fullName(s),
    email: s.email,
    about: currentPrograms(s).flatMap((p) => p.programName ?? []).join(" and "),
    facts: [
      ["Email", s.email],
      ["Phone", s.phone],
      ["Date of birth", s.dateOfBirth && formatDate(s.dateOfBirth)],
      ["Address", s.address],
      ["Joined", formatDate(s.createdAt)],
    ],
    numbers: [
      ["GPA", results.gpa === null ? "Not yet" : results.gpa.toFixed(2)],
      ["Subjects", mine.length],
      ["Credits with a grade", results.gpaCredits],
    ],
    courses: mine.map((c) => c.offering).sort(newestFirst),
    student: s,
  };
}

export default function ProfilePage() {
  const role = useRole();
  const teacher = role === "TEACHER";
  const state = useLoad(useCallback(() => loadProfile(teacher), [teacher]));
  const password = useSheet();

  return (
    <DetailPage what="profile" state={state} name={() => "My profile"}>
      {(p) => (
        <>
          <PhotoBand
            photo={teacher ? "hall" : "windows"}
            outside="-mx-6 -mt-6 mb-6 border-b border-line max-md:-mx-4 max-md:-mt-4 max-md:mb-4"
            className="px-6 py-8 max-md:px-4 max-md:py-5 @2xl:min-h-60"
          >
            <div className="flex items-center gap-6 max-md:gap-4">
              <Avatar name={p.name || p.email} className="size-28 border-4! border-gold! bg-surface! text-4xl! max-md:size-18 max-md:text-2xl!" />
              <div className="min-w-0 animate-slide">
                <p className="text-sm font-medium text-ink">{role && roleLabels[role]}</p>
                <h1 className="text-[clamp(1.625rem,4cqw,2.75rem)] leading-tight font-bold tracking-tight break-words text-[var(--logo-name)]">
                  {p.name || p.email}
                </h1>
                {p.about && <p className="mt-1 text-base text-muted">{p.about}</p>}
              </div>
            </div>
          </PhotoBand>

          <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
              {p.student && (
                <Panel title="My studies">
                  <StudyList student={p.student} className="p-5 max-md:p-4" />
                </Panel>
              )}
              <Panel title="About me">
                <dl className="grid gap-x-8 gap-y-5 p-5 text-sm max-md:p-4 @xl:grid-cols-2">
                  {p.facts.map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-ui text-muted">{label}</dt>
                      <dd className="mt-0.5 text-base break-words">{value || <span className="text-muted">Not set</span>}</dd>
                    </div>
                  ))}
                </dl>
                <p className="border-t border-line px-5 py-3 text-ui text-muted max-md:px-4">
                  Something is wrong or missing? Ask the office to change it.
                </p>
              </Panel>
              <Courses courses={p.courses} teacher={teacher} />
            </div>

            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-panel bg-deep text-on-deep">
                <dl className="relative grid grid-cols-2 gap-x-4 gap-y-5 p-5">
                  {p.numbers.map(([label, value], i) => (
                    <div key={label} className="flex flex-col-reverse justify-end first:nth-last-of-type-3:col-span-2">
                      <dt className="mt-1 text-sm text-on-deep-muted">{label}</dt>
                      <dd className={i === 0 ? "text-5xl leading-none font-bold text-gold" : "text-3xl leading-none font-bold"}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <Panel title="Password">
                <div className="p-5 text-sm max-md:p-4">
                  <p className="text-muted">You can change your password whenever you want.</p>
                  <Button className="mt-4" onClick={() => password.show()}>
                    <KeyRound aria-hidden className="size-4" />
                    Change password
                  </Button>
                </div>
              </Panel>
            </div>
          </div>

          <ChangePasswordSheet key={password.id} open={password.open} onClose={password.close} />
        </>
      )}
    </DetailPage>
  );
}

function Courses({ courses, teacher }: { courses: Offering[]; teacher: boolean }) {
  const list = teacher ? "/dashboard/offerings" : "/dashboard/my-subjects";
  const { visible, more } = useShowMore(courses);

  return (
    <Panel title={teacher ? "Subjects I teach" : "My subjects"} action={<MoreLink href={list}>See all</MoreLink>}>
      {courses.length === 0 && (
        <p className="p-5 text-sm text-muted">
          {teacher ? "An administrator chooses the subjects that you teach." : "You are not in a subject yet."}
        </p>
      )}
      <ul className="divide-y divide-line">
        {visible.map((o) => (
          <li key={o.id}>
            <Link
              href={`${list}/${o.id}`}
              className="group row-mark flex items-center gap-4 px-5 py-3 -outline-offset-2 transition-colors hover:bg-wash max-md:px-4"
            >
              <span className="block h-14 w-24 shrink-0 overflow-hidden rounded-control">
                <Photo lazy name={subjectPhoto(o.courseName)} className="size-full transition-[scale] duration-300 group-hover:scale-110" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words group-hover:text-accent">{o.courseName}</span>
                <span className="block text-ui text-muted">
                  {o.courseCode}, {o.termName}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <ShowMore {...more} className="border-t border-line px-5 py-3" />
    </Panel>
  );
}
