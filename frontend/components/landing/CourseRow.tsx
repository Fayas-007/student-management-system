"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/cx";
import { subjectPhoto } from "@/lib/photos";

const courses = [
  "Principles of Management",
  "Web Design Basics",
  "Academic English",
  "Database Systems",
  "Financial Accounting",
  "Computer Systems",
  "Marketing Fundamentals",
  "Business Mathematics",
  "Project Management",
  "Programming Fundamentals",
  "Business Statistics",
  "Entrepreneurship",
  "Software Testing",
  "Business Communication",
];

// Courses that pass by without an end. The row stops under the mouse and with the button.
export function CourseRow() {
  const [paused, setPaused] = useState(false);

  return (
    <section aria-labelledby="courses-title" className="overflow-hidden pt-16 max-sm:pt-12">
      <div className="mx-auto flex max-w-[84rem] items-end justify-between gap-6 px-6 max-sm:px-4">
        <div>
          <span aria-hidden className="mb-5 block h-1 w-14 rounded-full bg-gold" />
          <h2 id="courses-title" className="text-4xl font-semibold tracking-tight text-balance max-sm:text-3xl">
            A picture for every subject
          </h2>
          <p className="mt-3 text-lg text-muted max-sm:text-base">Students find their way back at a glance.</p>
        </div>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Move the subjects" : "Stop the subjects"}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-[color,border-color,scale] hover:scale-105 hover:border-accent hover:text-accent motion-reduce:hidden"
        >
          {paused ? <Play aria-hidden className="size-5" /> : <Pause aria-hidden className="size-5" />}
        </button>
      </div>

      <div
        className={cx(
          "mt-6 flex w-max animate-row py-4 hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:overflow-x-auto",
          paused && "[animation-play-state:paused]"
        )}
      >
        <Row />
        <Row copy />
      </div>
    </section>
  );
}

function Row({ copy }: { copy?: boolean }) {
  return (
    <ul aria-hidden={copy} className={cx("flex shrink-0 gap-5 pr-5", copy && "motion-reduce:hidden")}>
      {courses.map((name) => (
        <li
          key={name}
          className="group w-64 overflow-hidden rounded-panel border border-line bg-surface transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-2 hover:border-gold hover:shadow-float max-sm:w-52"
        >
          <span className="block h-36 overflow-hidden max-sm:h-28">
            <Photo lazy name={subjectPhoto(name)} className="size-full transition-[scale] duration-500 group-hover:scale-110" />
          </span>
          <span className="block truncate px-4 py-3 text-sm font-semibold group-hover:text-accent">{name}</span>
        </li>
      ))}
    </ul>
  );
}
