import Image from "next/image";
import type { ReactNode } from "react";
import { LogoMark, Wordmark } from "@/components/shell/Wordmark";
import { StudyPattern } from "@/components/ui/StudyPattern";
import university from "@/public/photos/university.webp";

// The page used to sign in, register, verify and reset a password: a photo of an old
// university next to a card with the form. On phones the photo is above the card.
export default function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  // Under the form, for example a link to the other form
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main data-photo-page className="grid flex-1 bg-paper max-lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(34rem,42%)]">
      <div>
        <div className="relative h-52 overflow-hidden bg-deep lg:sticky lg:top-0 lg:h-dvh">
          <Image
            src={university}
            alt=""
            fill
            preload
            placeholder="blur"
            sizes="(width < 64rem) 100vw, 58vw"
            className="object-cover dark:brightness-65"
          />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-deep from-55% to-transparent px-12 pt-40 pb-12 text-on-deep max-lg:hidden">
            <div className="max-w-xl animate-rise">
              <p className="text-3xl font-semibold text-balance">Your courses, deadlines and marks in one place</p>
              <p className="mt-3 text-base text-on-deep-muted">
                Students hand in their work here, teachers mark it, and results are published when they are ready.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col items-center px-4 pb-10 sm:px-8 lg:justify-center lg:py-10">
        <StudyPattern className="text-accent/8 dark:hidden" />
        <div className="relative w-full max-w-[456px] animate-rise rounded-panel border border-line bg-surface p-8 shadow-lift max-lg:-mt-12 max-sm:p-5">
          <Wordmark />
          <h1 className="mt-7 text-2xl font-semibold text-ink max-sm:mt-5">{title}</h1>
          {subtitle && <p className="mt-2 text-sm break-words text-muted">{subtitle}</p>}
          <div className="mt-6 [&_button[type=submit]]:h-11 [&_input]:h-11">{children}</div>
          {footer && <p className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">{footer}</p>}
        </div>
        <p className="relative mt-6 text-ui text-muted">Nexora, student management system</p>
      </div>
    </main>
  );
}

// Shown for a moment while we check whether the user is already signed in.
export function AuthLoading() {
  return (
    <main role="status" aria-label="Loading" className="flex flex-1 items-center justify-center">
      <LogoMark className="size-12 animate-pulse" />
    </main>
  );
}
