import { GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { MoreLink } from "@/components/ui/TextLink";
import { count } from "@/lib/labels";
import { groupByProgram, type Curriculum, programDetail, programParts } from "@/lib/studies";
import { pastDetail } from "@/lib/titles";
import type { MyCourse, PastStudy } from "@/lib/types";

// Whole programs only: the ones in progress with a bar, and the completed ones. The subjects
// are on the page "My subjects".
export function MyPrograms({ curricula, courses, past }: { curricula: Curriculum[]; courses: MyCourse[]; past: PastStudy[] }) {
  const groups = groupByProgram(curricula, courses, (c) => ({ courseId: c.offering.courseId, batchId: c.offering.batchId }));
  const current = groups.filter((g) => g.curriculum && !g.curriculum.program.finished);
  const completed = [
    ...curricula
      .filter((c) => c.program.finished)
      .map(({ program: p }) => ({ key: `program-${p.programId}`, name: p.programName, detail: `${programDetail(p)}, at this institute` })),
    // The newest first. Without a year last.
    ...past
      .toSorted((a, b) => (b.finishedYear ?? 0) - (a.finishedYear ?? 0))
      .map((p) => ({ key: `past-${p.id}`, name: p.name, detail: pastDetail(p) })),
  ];

  return (
    <>
      <Panel title={current.length > 1 ? "My programs" : "My program"} action={<MoreLink href="/dashboard/my-subjects">See the subjects</MoreLink>}>
        {current.length === 0 && <p className="p-5 text-sm text-muted">You are not in a program at the moment. The office chooses it for you.</p>}
        <ul className="divide-y divide-line">
          {current.map(({ curriculum, items }) => {
            const { program } = curriculum!;
            const { past: done, now, total } = programParts(curriculum, items);
            const percent = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <li key={program.programId} className="p-5 max-md:p-4">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0">
                    <h3 className="text-xl leading-snug font-bold tracking-tight break-words">{program.programName}</h3>
                    <p className="mt-0.5 text-sm text-muted">{programDetail(program)}</p>
                  </div>
                  <Badge tone="warn">In progress</Badge>
                </div>
                {total > 0 && (
                  <>
                    <div className="mt-5 flex items-center gap-4">
                      <Progress value={done} max={total} label={`Completed part of ${program.programName}`} className="h-3! flex-1" />
                      <span className="shrink-0 text-xl leading-none font-bold tabular-nums">{percent}%</span>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {done} of {count(total, "subject")} done{now > 0 && `, ${now} more this semester`}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {completed.length > 0 && (
        <Panel title="Completed studies">
          <ul className="divide-y divide-line">
            {completed.map((c) => (
              <li key={c.key} className="flex items-center gap-4 px-5 py-4 max-md:px-4">
                <GraduationCap aria-hidden strokeWidth={1.5} className="size-7 shrink-0 text-accent" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words">{c.name}</p>
                  <p className="text-sm break-words text-muted">{c.detail}</p>
                </div>
                <Badge tone="ok">Completed</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
