import { Award, BookOpen, FileText, type LucideIcon, Megaphone } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/shell/Wordmark";
import { Spinner } from "@/components/ui/Spinner";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { cx } from "@/lib/cx";
import { type AreaTone, tile } from "@/lib/tones";
import campus from "@/public/uni-background.jpeg";

const parts: { label: string; icon: LucideIcon; tone: AreaTone }[] = [
  { label: "Courses", icon: BookOpen, tone: "teal" },
  { label: "Assignments", icon: FileText, tone: "orange" },
  { label: "Results", icon: Award, tone: "violet" },
  { label: "News", icon: Megaphone, tone: "rose" },
];

// The page used to sign in, register, verify and reset a password: a picture of the
// campus next to the form. On phones the picture is a strip above it.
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
    <main className="grid flex-1 bg-surface dark:bg-paper max-lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(32rem,40%)]">
      <div className="lg:col-start-1 lg:row-start-1">
        <div className="lg:sticky lg:top-0">
          <div className="relative h-44 lg:h-dvh">
            <Image
              src={campus}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(width < 64rem) 100vw, 60vw"
              className="object-cover dark:brightness-75 object-[60%_60%]"
            />
            <div className="absolute inset-x-8 bottom-8 max-w-xl animate-rise overflow-hidden rounded-panel bg-deep px-7 py-6 text-on-deep max-lg:hidden">
              <StudyPattern moving className="text-white/10 dark:text-white/6" />
              <p className="relative text-xl font-semibold">Your courses, deadlines and marks in one place</p>
              <p className="relative mt-2 text-sm text-on-deep-muted">
                Students hand in their work here, teachers mark it, and results are published when they are ready.
              </p>
              <ul className="relative mt-5 grid grid-cols-4 gap-3 text-center text-ui font-medium text-ink">
                {parts.map(({ label, icon: Icon, tone }) => (
                  <li key={label} className="flex flex-col items-center gap-2 rounded-panel bg-surface px-2 py-3">
                    <span className={cx("flex size-9 items-center justify-center rounded-control", tile[tone])}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center px-4 py-10 sm:px-8 lg:col-start-2 lg:row-start-1 lg:justify-center">
        <div className="w-full max-w-[400px]">
          <Wordmark />
          <h1 className="mt-8 text-2xl font-semibold text-ink max-lg:mt-6">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm break-words text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && (
            <p className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">{footer}</p>
          )}
        </div>
      </div>
    </main>
  );
}

// Shown for a moment while we check whether the user is already signed in.
export function AuthLoading() {
  return (
    <main role="status" aria-label="Loading" className="flex flex-1 items-center justify-center text-muted">
      <Spinner className="size-5" />
    </main>
  );
}
