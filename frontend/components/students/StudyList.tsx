import type { ReactNode } from "react";
import { TextLink } from "@/components/ui/TextLink";
import { cx } from "@/lib/cx";
import { programDetail } from "@/lib/studies";
import { pastDetail } from "@/lib/titles";
import type { Student } from "@/lib/types";

// What a student studies now, with a gold point, and has studied before, on one line down.
export function StudyList({ student, links, className }: { student: Student; links?: boolean; className?: string }) {
  const now = student.programs.filter((p) => !p.finished);
  const finished = student.programs.filter((p) => p.finished);
  // The newest first. Without a year last.
  const past = [...(student.pastStudies ?? [])].sort((a, b) => (b.finishedYear ?? 0) - (a.finishedYear ?? 0));

  return (
    <ol className={cx("text-sm", className)}>
      {now.length === 0 && <Entry now title="No program at the moment" detail="The office chooses the program." />}
      {[...now, ...finished].map((p) => (
        <Entry
          key={`${p.programId}-${p.batchId}`}
          now={!p.finished}
          title={
            links && p.programId ? (
              <TextLink href={`/dashboard/programs/${p.programId}`}>{p.programName}</TextLink>
            ) : (
              (p.programName ?? `Batch ${p.batchName}`)
            )
          }
          detail={
            <>
              {programDetail(p) || "No batch yet"}
              {p.programId && !p.batchId && p.title && ", no batch yet"}
            </>
          }
          note={p.finished ? "Finished here" : "Now"}
        />
      ))}
      {past.map((p) => (
        <Entry key={`past-${p.id}`} title={p.name} detail={pastDetail(p)} />
      ))}
    </ol>
  );
}

function Entry({ title, detail, note, now }: { title: ReactNode; detail: ReactNode; note?: string; now?: boolean }) {
  return (
    <li className="group/entry relative flex gap-4 pb-5 last:pb-0">
      <span aria-hidden className="absolute top-3 bottom-[-0.375rem] left-[5px] w-0.5 bg-line group-last/entry:hidden" />
      <span
        aria-hidden
        className={cx("relative mt-1.5 size-3 shrink-0 rounded-full", now ? "bg-gold ring-4 ring-gold-soft dark:ring-line" : "border-2 border-line-strong bg-surface")}
      />
      <span className="min-w-0 flex-1">
        <span className={cx("block break-words", now ? "text-base font-semibold" : "font-medium")}>{title}</span>
        <span className="block break-words text-muted">{detail}</span>
      </span>
      {note && <span className={cx("shrink-0 text-ui", now ? "font-medium text-accent" : "text-muted")}>{note}</span>}
    </li>
  );
}
