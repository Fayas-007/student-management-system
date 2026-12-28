"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CourseRow } from "@/components/landing/CourseRow";
import { CourseSteps } from "@/components/landing/CourseSteps";
import { Hero } from "@/components/landing/Hero";
import { Highlights } from "@/components/landing/Highlights";
import { Questions } from "@/components/landing/Questions";
import { RoleShowcase } from "@/components/landing/RoleShowcase";
import { ThemeSwitch } from "@/components/shell/ThemeSwitch";
import { Logo, Wordmark } from "@/components/shell/Wordmark";
import { ButtonLink } from "@/components/ui/Button";
import { Depth, Spot } from "@/components/ui/Depth";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import graduation from "@/public/photos/graduation.webp";

const sections = [
  { id: "roles", label: "For whom" },
  { id: "features", label: "What it does" },
  { id: "course", label: "How it works" },
  { id: "questions", label: "Questions" },
];

const footerLink = "py-1 hover:text-on-deep hover:underline focus-visible:outline-white";

export default function Home() {
  // Someone who is already signed in goes straight to the dashboard.
  useAuthRedirect();

  return (
    <div data-start-page className="flex flex-1 flex-col bg-surface dark:bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-surface dark:bg-paper">
        <div className="mx-auto flex h-16 max-w-[84rem] items-center justify-between gap-6 px-6 max-sm:px-4">
          <Wordmark />
          <nav aria-label="On this page" className="mr-auto flex gap-1 pl-4 whitespace-nowrap max-[56rem]:hidden">
            {sections.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="relative rounded-control px-3 py-2 after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:after:scale-x-100 text-sm font-medium text-muted lg:text-base transition-colors hover:text-ink"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 max-sm:gap-1">
            <ThemeSwitch />
            <ButtonLink href="/login" variant="primary">
              Sign in
            </ButtonLink>
          </div>
        </div>
        <div aria-hidden className="read-bar absolute inset-x-0 -bottom-px h-0.5 origin-left bg-gold" />
      </header>

      <main className="flex-1 overflow-x-clip">
        <Hero />
        <CourseRow />

        <Section id="roles" title="One place, three ways to work" text="Choose a role and see the page that opens after sign-in.">
          <RoleShowcase />
          <p className="mt-6 text-ui text-muted">The names and numbers in the pictures are sample data.</p>
        </Section>

        <Section id="features" tinted title="Made for the daily work" text="Small things that save time. Some of them you can try right here.">
          <Highlights />
        </Section>

        <Section id="course" title="How a course runs" text="From the plan of the institute to the mark of each student.">
          <CourseSteps />
        </Section>

        <Depth as="section" className="group/band relative overflow-hidden bg-deep">
          <Spot />
          <div className="absolute inset-0 overflow-hidden max-md:relative max-md:h-56 md:left-1/2">
            <Image
              src={graduation}
              alt="A hand holding up a graduation cap"
              fill
              placeholder="blur"
              sizes="(width < 48rem) 100vw, 50vw"
              className="glide object-cover transition-[scale] duration-700 group-hover/band:scale-105 dark:brightness-85"
            />
          </div>
          <div className="relative mx-auto max-w-[84rem] px-6 py-20 max-md:py-12 max-sm:px-4">
            <div className="reveal reveal-left max-w-md md:max-w-[40%]">
              <h2 className="text-4xl font-semibold tracking-tight text-balance text-on-deep max-sm:text-3xl">New student? Start here.</h2>
              <p className="mt-4 text-lg leading-8 text-on-deep-muted max-sm:text-base max-sm:leading-7">
                The office adds you with your email and gives you a first password. Sign in with it, and choose your
                own password whenever you like.
              </p>
              <Link
                href="/login"
                className="group mt-7 inline-flex h-14 items-center gap-2.5 rounded-control bg-gold px-7 text-lg font-semibold text-on-gold transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-gold-hover focus-visible:outline-white"
              >
                Sign in
                <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </Depth>

        <Section id="questions" title="Questions" text="Short answers before you start.">
          <Questions />
        </Section>
      </main>

      <footer className="bg-deep text-sm text-on-deep-muted">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-7 max-sm:px-4">
          {/* The logo for a dark background, in both themes */}
          <p data-theme="dark" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-on-deep-muted">
            <Logo className="h-9" />
            Student management system
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
            <Link href="/login" className={footerLink}>
              Sign in
            </Link>
            <Link href="/forgot-password" className={footerLink}>
              Forgot password
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Section({
  id,
  title,
  text,
  tinted,
  children,
}: {
  id: string;
  title: string;
  text: string;
  // On the grey background with the line drawings
  tinted?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={tinted ? "relative scroll-mt-16 overflow-hidden border-y border-line bg-paper" : "scroll-mt-16"}
    >
      {tinted && <StudyPattern moving className="text-accent/8 dark:hidden" />}
      <div className="relative mx-auto max-w-[84rem] px-6 py-20 max-sm:px-4 max-sm:py-14">
        <div className="reveal reveal-left mb-10 max-sm:mb-8">
          <span aria-hidden className="mb-5 block h-1 w-14 rounded-full bg-gold" />
          <h2 id={`${id}-title`} className="text-4xl font-semibold tracking-tight text-balance max-sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 text-lg text-muted max-sm:text-base">{text}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
