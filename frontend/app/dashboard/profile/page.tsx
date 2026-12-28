"use client";

import { BookOpen } from "lucide-react";
import { useCallback } from "react";
import { HomePanel, HomeRow } from "@/components/home/HomePanel";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { CourseCode } from "@/components/ui/Cells";
import { DetailPage } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { PageHeader } from "@/components/ui/PageHeader";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { useRole } from "@/hooks/useRole";
import { read } from "@/lib/api";
import { cx } from "@/lib/cx";
import { formatDate } from "@/lib/format";
import { fullName, roleLabels } from "@/lib/labels";
import { cover, toneOf } from "@/lib/tones";
import type { MyCourse, Offering, Student, Teacher } from "@/lib/types";

type Profile = { name: string; email: string; facts: [string, string | null][] };

async function loadProfile(teacher: boolean): Promise<Profile> {
  if (teacher) {
    const t = await read<Teacher>("/api/teachers/me");
    return {
      name: fullName(t),
      email: t.email,
      facts: [
        ["Phone", t.phone],
        ["Department", t.departmentName],
        ["Job title", t.jobTitle],
      ],
    };
  }

  const s = await read<Student>("/api/students/me");
  return {
    name: fullName(s),
    email: s.email,
    facts: [
      ["Batch", s.batchName],
      ["Phone", s.phone],
      ["Date of birth", s.dateOfBirth && formatDate(s.dateOfBirth)],
      ["Address", s.address],
      ["Joined", formatDate(s.createdAt)],
    ],
  };
}

export default function ProfilePage() {
  const role = useRole();
  const state = useLoad(useCallback(() => loadProfile(role === "TEACHER"), [role]));

  return (
    <DetailPage what="profile" state={state} name={() => "My profile"}>
      {(p) => (
        <>
          <PageHeader title="My profile" description="Something is wrong or missing? Ask the office to change it." />
          <div className="grid items-start gap-6 @3xl:grid-cols-2">
            <section className="overflow-hidden rounded-panel border border-line bg-surface">
              <div className={cx("relative h-24 overflow-hidden", cover[toneOf(p.name || p.email)])}>
                <StudyPattern moving className="text-white/15 dark:text-white/5" />
              </div>
              <div className="relative -mt-10 border-b border-line px-5 pb-4">
                <span className="inline-block rounded-full bg-surface p-1">
                  <Avatar name={p.name || p.email} className="size-18 text-xl" />
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h2 className="text-xl font-semibold break-words">{p.name}</h2>
                  {role && <Badge tone={role === "TEACHER" ? "violet" : "blue"}>{roleLabels[role]}</Badge>}
                </div>
                <p className="mt-0.5 text-sm break-words text-muted">{p.email}</p>
              </div>
              <Details items={p.facts} />
            </section>
            <MyCourses teacher={role === "TEACHER"} />
          </div>
        </>
      )}
    </DetailPage>
  );
}

type CourseRow = { id: number; code: string; name: string; detail: string };

async function loadCourses(teacher: boolean): Promise<CourseRow[]> {
  const offerings = teacher
    ? await read<Offering[]>("/api/offerings")
    : (await read<MyCourse[]>("/api/offerings/mine")).map((c) => c.offering);

  return offerings
    .sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""))
    .map((o) => ({ id: o.id, code: o.courseCode, name: o.courseName, detail: o.termName }));
}

function MyCourses({ teacher }: { teacher: boolean }) {
  const state = useLoad(useCallback(() => loadCourses(teacher), [teacher]));
  const list = teacher ? "/dashboard/offerings" : "/dashboard/my-courses";

  return (
    <HomePanel
      title={teacher ? "Courses you teach" : "Your courses"}
      icon={BookOpen}
      action={<MoreLink href={list}>See all</MoreLink>}
      state={state}
      rowKey={(c) => c.id}
      empty={teacher ? "An administrator chooses the courses that you teach." : "You are not in a course yet."}
    >
      {(c) => <HomeRow href={`${list}/${c.id}`} start={<CourseCode code={c.code} />} title={c.name} detail={c.detail} />}
    </HomePanel>
  );
}
