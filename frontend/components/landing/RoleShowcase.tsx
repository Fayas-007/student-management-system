"use client";

import { Check, GraduationCap, type LucideIcon, Presentation, Settings2 } from "lucide-react";
import type { StaticImageData } from "next/image";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { Depth } from "@/components/ui/Depth";
import { cx } from "@/lib/cx";
import { tile } from "@/lib/tones";
import adminDark from "@/public/screens/admin-dark.webp";
import adminLight from "@/public/screens/admin-light.webp";
import studentDark from "@/public/screens/student-dark.webp";
import studentLight from "@/public/screens/student-light.webp";
import teacherDark from "@/public/screens/teacher-dark.webp";
import teacherLight from "@/public/screens/teacher-light.webp";
import { AppPicture } from "./AppPicture";

const roles: {
  name: string;
  one: string;
  icon: LucideIcon;
  light: StaticImageData;
  dark: StaticImageData;
  can: string[];
}[] = [
  {
    name: "Students",
    one: "student",
    icon: GraduationCap,
    light: studentLight,
    dark: studentDark,
    can: [
      "See your subjects, with the term and the teacher",
      "Hand in assignments as text or files",
      "Read your marks and the teacher's feedback",
    ],
  },
  {
    name: "Teachers",
    one: "teacher",
    icon: Presentation,
    light: teacherLight,
    dark: teacherDark,
    can: [
      "Set assignments with a due date and files",
      "See who has handed in, and who is late",
      "Mark the work and write feedback",
    ],
  },
  {
    name: "Administrators",
    one: "administrator",
    icon: Settings2,
    light: adminLight,
    dark: adminDark,
    can: [
      "Add users, programs, batches and terms",
      "Offer subjects and choose their teachers",
      "Enroll a whole batch in a subject at once",
    ],
  },
];

// Choose a role, and see the home page that this role gets.
export function RoleShowcase() {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);

  function onKeyDown(e: KeyboardEvent) {
    const next = {
      ArrowDown: open + 1,
      ArrowRight: open + 1,
      ArrowUp: open - 1,
      ArrowLeft: open - 1,
      Home: 0,
      End: roles.length - 1,
    }[e.key];

    if (next === undefined) return;

    e.preventDefault();
    const to = (next + roles.length) % roles.length;
    setOpen(to);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
  }

  return (
    <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
      <div
        ref={list}
        role="tablist"
        aria-label="Roles"
        onKeyDown={onKeyDown}
        className="reveal reveal-left grid gap-2 max-lg:grid-cols-3"
      >
        {roles.map(({ name, icon: Icon, can }, i) => {
          const on = i === open;

          return (
            <button
              key={name}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-${i}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setOpen(i)}
              className={cx(
                "group relative overflow-hidden rounded-panel border p-4 text-left transition-[background-color,border-color,box-shadow,translate] duration-300 lg:hover:translate-x-1 max-lg:p-3 max-sm:px-1",
                on ? "border-line bg-surface shadow-lift" : "border-transparent hover:bg-wash"
              )}
            >
              {on && <span aria-hidden className={cx("absolute inset-y-0 left-0 w-1 animate-fade-in max-lg:inset-x-0 max-lg:top-auto max-lg:h-1 max-lg:w-auto bg-gold")} />}
              <span className="flex items-center gap-3 max-sm:flex-col max-sm:gap-1.5">
                <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-control transition-[scale,rotate] duration-300 group-hover:scale-110 group-hover:-rotate-6", tile[on ? "gold" : "teal"])}>
                  <Icon aria-hidden className="size-5" />
                </span>
                <span className="text-base font-semibold max-sm:text-xs max-sm:tracking-tight">{name}</span>
              </span>
              {/* Opens and closes by its height */}
              <span
                aria-hidden={!on}
                className={cx(
                  "grid transition-[grid-template-rows,opacity] duration-300 max-lg:hidden",
                  on ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <span className="overflow-hidden">
                  <Can can={can} className="pt-4" />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        <Depth className="reveal reveal-right">
          <div className="tilt grid overflow-hidden rounded-panel border border-line bg-surface shadow-float">
            {roles.map(({ name, one, light, dark }, i) => (
              <div
                key={name}
                role="tabpanel"
                id={`${id}-${i}`}
                aria-labelledby={`${id}-tab-${i}`}
                aria-hidden={i !== open}
                className={cx(
                  "col-start-1 row-start-1 transition-[opacity,transform] duration-500",
                  i !== open && "pointer-events-none translate-y-3 scale-[1.02] opacity-0"
                )}
              >
                <AppPicture light={light} dark={dark} eager={i === 0} alt={`The home page of a ${one} in Nexora`} />
              </div>
            ))}
          </div>
        </Depth>
        <Can key={open} can={roles[open].can} className="mt-5 animate-rise lg:hidden" />
      </div>
    </div>
  );
}

function Can({ can, className }: { can: string[]; className?: string }) {
  return (
    <span className={cx("block space-y-2.5 text-sm", className)}>
      {can.map((line) => (
        <span key={line} className="flex gap-2.5">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
          {line}
        </span>
      ))}
    </span>
  );
}
