"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PhotoBand } from "@/components/ui/PhotoBand";
import { formatDate, splitDateTime, today } from "@/lib/format";
import type { PhotoName } from "@/lib/photos";

const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "Asia/Colombo" });

// By the clock of the institute
function greeting() {
  const hour = Number(splitDateTime(new Date().toISOString()).clock.slice(0, 2));
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

// The top of the home pages: a large greeting with the name, and the one thing that matters
// now, as a link.
export function HomeHero({
  name,
  photo,
  about,
  href,
  children,
}: {
  name?: string;
  photo: PhotoName;
  // One line under the name
  about?: string | null;
  // The page where the user can do something about the text
  href?: string;
  children: ReactNode;
}) {
    return (
    <PhotoBand
      photo={photo}
      outside="mb-6 animate-rise rounded-panel border border-line max-md:mb-4"
      className="px-5 py-6 @2xl:min-h-72 @2xl:px-8 @2xl:py-8"
    >
      <p className="text-base font-medium text-muted">
        {weekday.format(new Date())}, {formatDate(today())}
      </p>
      <h1 className="mt-2 text-[clamp(2rem,5cqw,4rem)] leading-[1.15] font-bold tracking-tight text-[var(--logo-name)]">
        <span className="block animate-slide">
          {greeting()}
          {name && ","}
        </span>
        {name && (
          <>
            <span className="sr-only">{name}</span>
            <Name name={name} />
          </>
        )}
      </h1>
      {about && <p className="mt-3 text-base font-medium text-ink @2xl:text-lg">{about}</p>}
      <div className="mt-4 text-base text-muted @2xl:text-lg">
        {href ? (
          <Link href={href} className="group inline-flex items-center gap-2 font-medium text-ink transition-colors hover:text-accent max-md:min-h-10">
            {children}
            <ArrowRight aria-hidden className="size-5 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
          </Link>
        ) : (
          children
        )}
      </div>
    </PhotoBand>
  );
}

// The letters of the name come up one after the other. It plays once, when the page opens.
function Name({ name }: { name: string }) {
  return (
    <span aria-hidden className="block overflow-hidden break-words text-accent">
      {[...name].map((letter, i) => (
        <span key={i} className="inline-block animate-letter whitespace-pre" style={{ animationDelay: `${250 + i * 55}ms` }}>
          {letter}
        </span>
      ))}
    </span>
  );
}
