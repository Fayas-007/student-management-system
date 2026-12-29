import Image from "next/image";
import type { ReactNode } from "react";
import { LogoMark, Wordmark } from "@/components/shell/Wordmark";
import { Depth } from "@/components/ui/Depth";
import { StudyPattern } from "@/components/ui/StudyPattern";
import hall from "@/public/photos/library-hall.webp";

// The page used to sign in, register, verify and reset a password: a photo of the reading
// room of an old university library next to a card with the form. On phones the photo is above the card.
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
        <Depth className="@container relative h-52 overflow-hidden bg-[#2a1c12] lg:sticky lg:top-0 lg:h-dvh">
          <div className="depth absolute -inset-3 [--depth:-10px]">
            <Image
              src={hall}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(width < 64rem) 100vw, max(58vw, 150vh)"
              className="animate-settle object-cover lg:object-[35%_100%] dark:brightness-85"
            />
          </div>
          {/* On the dark floor of the room: the size follows the width of the photo and the
              height of the window, so the text stays below the lit tables. */}
          <div className="absolute inset-x-0 bottom-0 animate-rise px-[5cqw] pb-[4.2vh] text-white max-lg:hidden">
            <p className="text-[min(6.6cqw,6.6vh)] leading-[1.08] font-bold tracking-tight">
              Your subjects, deadlines
              <br />
              and marks <span className="text-gold">in one place</span>
            </p>
            <p className="mt-[1.2vh] text-[clamp(1rem,min(2.4cqw,2.4vh),1.5rem)] font-semibold">
              Hand in your work, and see your marks here.
            </p>
          </div>
        </Depth>
      </div>

      <div className="relative flex flex-col items-center px-4 pb-10 sm:px-8 lg:justify-center lg:py-10">
        <StudyPattern className="text-accent/8 dark:hidden" />
        <div className="relative w-full max-w-[456px] animate-rise rounded-panel border border-line bg-surface p-8 shadow-lift max-lg:-mt-12 max-sm:p-5">
          <Wordmark />
          <h1 className="mt-7 text-2xl font-semibold text-ink max-sm:mt-5">{title}</h1>
          {subtitle && <p className="mt-2 text-sm break-words text-muted">{subtitle}</p>}
          <div data-form className="mt-6 [&_button[type=submit]]:h-11 [&_input]:h-11">{children}</div>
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
