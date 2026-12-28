import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { toneOf, tile } from "@/lib/tones";
import { Avatar } from "./Avatar";
import { Progress } from "./Progress";
import { RowLink } from "./TextLink";

// Table cells that several lists share.

// A person: initials, name, and a second line such as the email.
export function PersonCell({
  name,
  detail,
  onOpen,
}: {
  name: string;
  detail?: ReactNode;
  // Makes the name a button, for example to open the details
  onOpen?: () => void;
}) {
  return (
    <span className="flex items-center gap-3 py-1">
      <Avatar name={name} />
      <span className="min-w-0">
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="block rounded-control text-left font-medium underline-offset-2 hover:text-accent hover:underline max-md:min-h-10"
          >
            {name}
          </button>
        ) : (
          <span className="block">{name}</span>
        )}
        {detail && <span className="block text-ui font-normal break-words text-muted">{detail}</span>}
      </span>
    </span>
  );
}

// A course: its code in a tile, its name, and a second line.
export function CourseCell({
  code,
  name,
  detail,
  href,
}: {
  code: string;
  name: string;
  detail?: ReactNode;
  href?: string;
}) {
  return (
    <span className="flex items-center gap-3 py-1">
      <CourseCode code={code} />
      <span className="min-w-0 in-[table]:min-w-36">
        {href ? <RowLink href={href}>{name}</RowLink> : <span className="block font-medium">{name}</span>}
        {detail && <span className="line-clamp-1 max-w-xl text-ui font-normal text-muted">{detail}</span>}
      </span>
    </span>
  );
}

// The code in the colour of the course
export function CourseCode({ code }: { code: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-9 min-w-16 shrink-0 items-center justify-center rounded-control px-2 text-xs font-semibold",
        tile[toneOf(code)]
      )}
    >
      {code}
    </span>
  );
}

// "11 of 40" with a bar. Without a maximum, only the number.
export function PartCell({
  value,
  max,
  label,
  narrow,
}: {
  value: number;
  max: number | null;
  label: string;
  narrow?: boolean;
}) {
  if (!max) return <span className="tabular-nums">{value}</span>;

  return (
    <span className={cx("block tabular-nums", narrow ? "w-16" : "w-28")}>
      {value} <span className="text-muted">of {max}</span>
      <Progress value={value} max={max} label={label} className="mt-1" />
    </span>
  );
}
