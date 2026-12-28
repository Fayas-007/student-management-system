import Link from "next/link";
import { Depth } from "@/components/ui/Depth";
import { type MenuItem, RowMenu } from "@/components/ui/Menu";
import { Photo } from "@/components/ui/Photo";
import { Progress } from "@/components/ui/Progress";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { daysBetween } from "@/lib/days";
import { formatDate, formatRelative, today } from "@/lib/format";
import { count } from "@/lib/labels";
import { groupPhoto } from "@/lib/photos";
import type { Batch } from "@/lib/types";

// A batch: its name in large letters beside a photo, its students, and how far it is.
export function BatchCard({ batch: b, menu }: { batch: Batch; menu: MenuItem[] }) {
  const length = b.startDate && b.expectedEndDate ? Math.max(1, daysBetween(b.startDate, b.expectedEndDate)) : null;
  const passed = length ? Math.min(length, Math.max(0, daysBetween(b.startDate!, today()))) : 0;

  return (
    <Depth as="article" className="group lean relative flex h-full flex-col overflow-hidden rounded-panel border border-line bg-surface [--lean:1.2deg] hover:shadow-lift">
      <div className="relative flex min-h-28 items-center bg-deep text-on-deep">
        <h2 className="w-1/2 px-5 py-4">
          <span className="block text-ui text-on-deep-muted">Batch</span>
          <Link
            href={`/dashboard/batches/${b.id}`}
            className="block text-4xl leading-tight font-bold tracking-tight break-words transition-colors hover:text-gold focus-visible:outline-white"
          >
            {b.name}
          </Link>
        </h2>
        <div aria-hidden className="curve-left absolute inset-y-0 right-0 left-[52%] bg-gold [--in:2.5rem] [--turn:62%]" />
        <div className="curve-left absolute inset-y-0 right-0 left-[calc(52%+4px)] overflow-hidden [--in:2.5rem] [--turn:52%]">
          <Photo lazy name={groupPhoto(b.id)} className="size-full transition-[scale] duration-500 group-hover:scale-105" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 max-md:p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold break-words">{b.programName ?? "No program yet"}</p>
            <p className="mt-0.5 text-muted">
              {count(b.studentCount, "student")}
              {b.status !== "ACTIVE" && (
                <span className="ml-2">
                  <StatusBadge status={b.status} />
                </span>
              )}
            </p>
          </div>
          <div className="-mx-2 -mt-1.5">
            <RowMenu label={`Actions for batch ${b.name}`} items={menu} />
          </div>
        </div>
        <div className="mt-auto pt-4 text-ui text-muted">
          {length ? (
            <>
              <Progress value={passed} max={length} label={`Time passed for batch ${b.name}`} />
              <p className="mt-2 flex flex-wrap justify-between gap-x-3">
                <span>Started {formatDate(b.startDate!)}</span>
                <span>
                  {b.expectedEndDate! < today() ? "Ended" : "Ends"} {formatRelative(b.expectedEndDate!)}
                </span>
              </p>
            </>
          ) : (
            "The dates are not set."
          )}
        </div>
      </div>
    </Depth>
  );
}
