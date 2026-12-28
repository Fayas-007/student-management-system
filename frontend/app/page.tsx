"use client";

import {
  Award,
  BookOpen,
  Check,
  FileText,
  GraduationCap,
  type LucideIcon,
  Presentation,
  Settings2,
  Upload,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo, Wordmark } from "@/components/shell/Wordmark";
import { ButtonLink } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { cx } from "@/lib/cx";
import type { PhotoName } from "@/lib/photos";
import { type AreaTone, cover, text as textTone, tile } from "@/lib/tones";
import graduation from "@/public/photos/graduation.webp";
import lecture from "@/public/photos/lecture.webp";

const roles: { name: string; icon: LucideIcon; tone: AreaTone; photo: PhotoName; can: string[] }[] = [
  {
    name: "Students",
    icon: GraduationCap,
    tone: "blue",
    photo: "books",
    can: [
      "See your courses, with the term and the teacher",
      "Hand in assignments as text or files",
      "Read your marks and the teacher's feedback",
    ],
  },
  {
    name: "Teachers",
    icon: Presentation,
    tone: "violet",
    photo: "hall",
    can: [
      "Set assignments with a due date and files",
      "See who has handed in, and who is late",
      "Mark the work and write feedback",
    ],
  },
  {
    name: "Administrators",
    icon: Settings2,
    tone: "orange",
    photo: "readingRoom",
    can: [
      "Add people, programs, batches and terms",
      "Offer courses and choose their teachers",
      "Enroll a whole batch in a course at once",
    ],
  },
];

const steps: { title: string; text: string; icon: LucideIcon; tone: AreaTone }[] = [
  {
    title: "A course is offered",
    text: "An administrator chooses the term, the teacher and the batch.",
    icon: BookOpen,
    tone: "teal",
  },
  { title: "Work is set", text: "The teacher publishes an assignment with a due date.", icon: FileText, tone: "orange" },
  { title: "Students hand it in", text: "They can replace their answer until the due date.", icon: Upload, tone: "blue" },
  { title: "It is marked", text: "Marks and feedback go back to each student.", icon: Award, tone: "violet" },
];

export default function Home() {
  // Someone who is already signed in goes straight to the dashboard.
  useAuthRedirect();

  return (
    <div className="flex flex-1 flex-col bg-surface dark:bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-surface dark:bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 max-sm:px-4">
          <Wordmark />
          <nav aria-label="Account" className="flex gap-2">
            <ButtonLink href="/login" variant="quiet">
              Sign in
            </ButtonLink>
            <ButtonLink href="/register" variant="primary" className="max-sm:hidden">
              Create account
            </ButtonLink>
          </nav>
        </div>
      </header>

      <main className="@container flex-1">
        <section className="grid bg-deep lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative flex items-center overflow-hidden px-6 py-14 max-sm:px-4 max-sm:py-10 lg:pr-10 lg:pl-[max(1.5rem,calc(50cqw-34.5rem))]">
            <StudyPattern moving className="text-white/10 dark:text-white/6" />
            <div className="relative w-full max-w-md animate-rise">
              <h1 className="text-3xl font-semibold text-balance text-on-deep">
                Courses, assignments and results for your institute
              </h1>
              <p className="mt-4 text-base text-on-deep-muted">
                Nexora is where students, teachers and administrators work together, from the first enrollment to the
                final mark.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center rounded-control bg-surface px-5 text-sm font-medium text-accent transition-colors hover:bg-accent-soft focus-visible:outline-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center rounded-control border border-on-deep-muted px-5 text-sm font-medium text-on-deep transition-colors hover:bg-white/10 focus-visible:outline-white"
                >
                  Create account
                </Link>
              </div>
            </div>
          </div>
          <div className="relative min-h-64 sm:min-h-96 lg:min-h-[34rem]">
            <Image
              src={lecture}
              alt="Students talking in the wooden rows of a lecture hall"
              fill
              preload
              placeholder="blur"
              sizes="(width < 64rem) 100vw, 60vw"
              className="object-cover dark:brightness-75 object-[62%_50%]"
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16 max-sm:px-4 max-sm:py-12">
          <h2 className="text-2xl font-semibold">What you can do here</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {roles.map(({ name, icon: Icon, tone, photo, can }) => (
              <div
                key={name}
                className="group overflow-hidden rounded-panel border border-line bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="relative h-32 overflow-hidden">
                  <Photo name={photo} className="w-full mask-none transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className={cx("flex items-center gap-3 px-6 py-3 text-white max-lg:px-4", cover[tone])}>
                  <Icon aria-hidden className="size-6 shrink-0" />
                  <h3 className="text-base font-semibold">{name}</h3>
                </div>
                <ul className="space-y-3 px-6 py-5 text-sm max-lg:px-4">
                  {can.map((text) => (
                    <li key={text} className="flex gap-3">
                      <Check aria-hidden className={cx("mt-0.5 size-4 shrink-0", textTone[tone], "dark:text-accent")} />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden border-y border-line bg-paper">
          <StudyPattern moving className="text-accent/8 dark:hidden" />
          <div className="relative mx-auto max-w-6xl px-6 py-16 max-sm:px-4 max-sm:py-12">
            <h2 className="text-2xl font-semibold">How a course runs</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li key={step.title} className="rounded-panel border border-line bg-surface p-5">
                  <span className={cx("flex size-10 items-center justify-center rounded-control", tile[step.tone])}>
                    <step.icon aria-hidden className="size-5" />
                  </span>
                  <p className="mt-4 text-sm font-semibold">
                    {i + 1}. {step.title}
                  </p>
                  <p className="mt-1.5 text-sm text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="grid lg:grid-cols-2">
          <div className="relative h-64 lg:h-96">
            <Image
              src={graduation}
              alt="A hand holding up a graduation cap"
              fill
              placeholder="blur"
              sizes="(width < 64rem) 100vw, 50vw"
              className="object-cover dark:brightness-75"
            />
          </div>
          <div className="flex items-center px-6 py-12 max-sm:px-4 lg:px-14">
            <div className="max-w-md">
              <BookOpen aria-hidden className="size-7 text-accent" />
              <h2 className="mt-4 text-2xl font-semibold">New student?</h2>
              <p className="mt-3 text-base text-muted">
                Create an account with your email and enter the code we send you. The institute then puts you in your
                batch and courses.
              </p>
              <p className="mt-3 text-base text-muted">Teachers get their account from an administrator.</p>
              <ButtonLink href="/register" variant="primary" className="mt-6">
                Create account
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-deep text-sm text-on-deep-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-7 max-sm:px-4">
          {/* The logo for a dark background, in both themes */}
          <p data-theme="dark" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-on-deep-muted">
            <Logo className="h-9" />
            Student management system
          </p>
          <nav aria-label="Footer" className="flex gap-6">
            <Link href="/login" className="py-1 hover:text-on-deep hover:underline focus-visible:outline-white">
              Sign in
            </Link>
            <Link href="/register" className="py-1 hover:text-on-deep hover:underline focus-visible:outline-white">
              Create account
            </Link>
            <Link href="/forgot-password" className="py-1 hover:text-on-deep hover:underline focus-visible:outline-white">
              Forgot password
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
