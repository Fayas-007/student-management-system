"use client";

import { Calculator, Check, FileText, type LucideIcon, Search, Smartphone, SunMoon, Upload } from "lucide-react";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { Ring } from "@/components/ui/Ring";
import { useSeen } from "@/hooks/useSeen";
import phoneDark from "@/public/screens/student-phone-dark.webp";
import phoneLight from "@/public/screens/student-phone-light.webp";
import studentDark from "@/public/screens/student-dark.webp";
import studentLight from "@/public/screens/student-light.webp";
import Image from "next/image";
import { cx } from "@/lib/cx";
import { type AreaTone, tile } from "@/lib/tones";
import { AppPicture } from "./AppPicture";

// Small working examples of what the app does.
export function Highlights() {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      <HandIn />
      <FinalResult />
      <Find />
      <TwoThemes />
      <Card icon={Smartphone} tone="teal" title="On your phone too" text="It works in the browser. There is nothing to install." className="md:max-lg:col-span-2">
        <div className="mx-auto h-64 w-52 translate-y-4 overflow-hidden transition-[translate] duration-500 group-hover:translate-y-0 rounded-t-[1.6rem] border-6 border-b-0 border-[#2a3338] bg-surface shadow-float dark:border-line-strong">
          <AppPicture light={phoneLight} dark={phoneDark} alt="The home page of a student on a phone" />
        </div>
      </Card>
    </div>
  );
}

function Card({
  icon: Icon,
  tone,
  title,
  text,
  className,
  onEnter,
  children,
}: {
  icon: LucideIcon;
  tone: AreaTone;
  title: string;
  text: string;
  className?: string;
  // When the mouse comes over the card
  onEnter?: () => void;
  children: ReactNode;
}) {
  return (
    <section
      onMouseEnter={onEnter}
      className={cx(
        "group reveal flex min-w-0 flex-col overflow-hidden rounded-panel border border-line bg-surface transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-gold hover:shadow-float",
        className
      )}
    >
      <div className="flex items-start gap-4 p-6 pb-5 max-sm:p-5">
        <span
          className={cx(
            "flex size-11 shrink-0 items-center justify-center rounded-control transition-[scale,rotate] duration-300 group-hover:scale-110 group-hover:-rotate-6",
            tile[tone]
          )}
        >
          <Icon aria-hidden className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted">{text}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end px-6 max-sm:px-5">{children}</div>
    </section>
  );
}

// Plays a small example when it comes into view, and again when the mouse comes over its card.
function useReplay() {
  const { ref, play } = useSeen<HTMLDivElement>();
  const [round, setRound] = useState(0);
  const last = useRef(0);

  function replay() {
    // Not while it still plays
    if (play !== "run" || Date.now() - last.current < 2500) return;

    last.current = Date.now();
    setRound((n) => n + 1);
  }

  return { ref, play, round, replay };
}

const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

function HandIn() {
  const { ref, play, round, replay } = useReplay();

  return (
    <Card icon={Upload} tone="teal" onEnter={replay} title="Hand in work in a minute" text="Write your answer or add files. You can change it until the due date.">
      <div key={round} ref={ref} data-play={play} aria-hidden className="mb-6 rounded-panel border border-line bg-paper p-4 text-sm">
        <div className="play-rise flex items-center gap-3 rounded-control border border-line bg-surface p-3">
          <FileText className="size-5 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">ER-diagram.pdf</span>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-control bg-line">
              <span className="play-fill block h-full origin-left bg-accent" style={after(500)} />
            </span>
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-ui text-muted">Due tomorrow, 5:00 pm</span>
          <span
            className="play-pop inline-flex items-center gap-1.5 rounded-control bg-ok-soft px-2.5 py-1 text-ui font-medium text-ok"
            style={after(1700)}
          >
            <Check className="size-4" />
            Handed in
          </span>
        </div>
      </div>
    </Card>
  );
}

// Two parts of a course, and how much each counts
const parts = [
  { key: "work", label: "Assignments", weight: 40, tone: "gold" },
  { key: "exam", label: "Final exam", weight: 60, tone: "teal" },
] as const;

function FinalResult() {
  const [marks, setMarks] = useState({ work: 82, exam: 74 });
  const points = parts.map((part) => (marks[part.key] * part.weight) / 100);
  const total = Math.round(points[0] + points[1]);

  return (
    <Card icon={Calculator} tone="gold" title="The final result adds itself up" text="Every part counts as much as the teacher decides. Try it: move the marks.">
      <div className="mb-6 flex items-center gap-5">
        <Ring size={104} max={100} parts={parts.map((part, i) => ({ value: points[i], tone: part.tone }))}>
          <output aria-label="Final result" className="text-xl font-semibold tabular-nums">
            {total}%
          </output>
        </Ring>
        <div className="min-w-0 flex-1 space-y-3">
          {parts.map((part) => (
            <label key={part.key} className="block text-ui">
              <span className="flex flex-wrap justify-between gap-x-2">
                <span>
                  {part.label} <span className="text-muted">{part.weight}%</span>
                </span>
                <span className="font-medium tabular-nums">{marks[part.key]}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={marks[part.key]}
                onChange={(e) => setMarks({ ...marks, [part.key]: Number(e.target.value) })}
                className="h-6 w-full cursor-pointer accent-accent max-md:h-10"
              />
            </label>
          ))}
        </div>
      </div>
    </Card>
  );
}

const found = [
  { code: "CS205", name: "Database Systems", text: "Subject" },
  { code: "CS201", name: "Data Structures and Algorithms", text: "Subject" },
];

function Find() {
  const { ref, play, round, replay } = useReplay();

  return (
    <Card icon={Search} tone="teal" onEnter={replay} title="Find anything with Ctrl K" text="Pages, users, subjects and batches, from every page." className="md:max-lg:col-span-2">
      <div key={round} ref={ref} data-play={play} aria-hidden className="mb-6 rounded-panel border border-line bg-surface text-sm shadow-lift">
        <div className="flex h-11 items-center gap-2.5 border-b border-line px-4">
          <Search className="size-4 text-muted" />
          <span className="play-type inline-block overflow-hidden border-r border-ink pr-px whitespace-nowrap" style={after(300)}>
            data
          </span>
        </div>
        <div className="p-2">
          {found.map((item, i) => (
            <div key={item.code} className="play-rise flex items-center gap-3 rounded-control p-2 first:bg-wash" style={after(1200 + i * 150)}>
              <span className={cx("flex h-9 w-16 shrink-0 items-center justify-center rounded-control text-xs font-semibold", tile.teal)}>
                {item.code}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{item.name}</span>
                <span className="block text-ui text-muted">{item.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// One picture on top of the other: the slider moves the edge between them.
function TwoThemes() {
  const [at, setAt] = useState(50);

  return (
    <Card icon={SunMoon} tone="gold" title="White or black, as you like" text="Nexora starts in light, and one click makes it dark. Drag the line to compare." className="md:col-span-2">
      <div className="relative -mr-6 overflow-hidden rounded-tl-panel border-t border-l border-line has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:-mr-5">
        <div className="relative aspect-[16/7] max-sm:aspect-[4/3]">
          <Image src={studentLight} alt="The home page of a student in white" fill unoptimized className="object-cover object-left-top" />
          <Image
            src={studentDark}
            alt="The same page in black"
            fill
            unoptimized
            className="object-cover object-left-top"
            style={{ clipPath: `inset(0 0 0 ${at}%)` }}
          />
          <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent" style={{ left: `${at}%` }}>
            <span className="absolute top-1/2 left-1/2 flex size-11 -translate-1/2 items-center justify-center gap-1.5 rounded-full border-2 border-accent bg-surface shadow-float">
              <span className="h-4 w-0.5 bg-muted" />
              <span className="h-4 w-0.5 bg-muted" />
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={at}
            onChange={(e) => setAt(Number(e.target.value))}
            aria-label="How much of the white page you see"
            className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
          />
        </div>
      </div>
    </Card>
  );
}
