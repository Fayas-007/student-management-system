import { ArrowRight, Award, CalendarClock, GraduationCap, Megaphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Depth, Spot } from "@/components/ui/Depth";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { cx } from "@/lib/cx";
import { type AreaTone, tile } from "@/lib/tones";
import lecture from "@/public/photos/lecture.webp";

const title = "Subjects, assignments and results for your institute";

// The top of the start page. The words of the title come up one after the other, and small
// messages like the ones in the app float on the photo.
export function Hero() {
  return (
    <section className="bg-accent-soft">
      <Depth className="relative overflow-hidden">
        <div className="absolute inset-0 max-lg:hidden dark:[--surface:#000]">
          <Curve className="left-[max(22%,50%-29rem)] bg-surface/60" rounding="18rem 0 0 18rem / 35% 0 0 65%" />
          <Curve className="left-[max(34%,50%-18rem)] bg-surface" rounding="16rem 0 0 16rem / 62% 0 0 38%" />
        </div>
        <StudyPattern moving className="text-accent/8" />
        <Spot className="bg-surface/70 dark:bg-white/5" />

        <div className="relative h-80 max-sm:h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:left-[max(50%,50%-3rem)] lg:h-auto">
          <div aria-hidden className="curve-down absolute inset-0 bg-gold [--in:9rem] [--turn:78%] lg:-left-7 lg:curve-left" />
          <div aria-hidden className="curve-down absolute inset-0 bg-deep [--in:11rem] [--turn:34%] lg:-left-6 lg:curve-left" />
          <div className="curve-down absolute inset-0 overflow-hidden [--in:10rem] [--turn:56%] max-lg:bottom-3 lg:curve-left">
            <div className="depth absolute -inset-4 [--depth:-12px]">
              <Image
                src={lecture}
                alt="Students talking in the wooden rows of a lecture hall"
                fill
                preload
                placeholder="blur"
                sizes="(width < 64rem) 100vw, 54vw"
                className="animate-settle object-cover object-[58%_40%] dark:brightness-85"
              />
            </div>
          </div>
        </div>

        <div className="relative mx-auto flex max-w-[84rem] items-center px-6 py-12 max-sm:px-4 max-sm:py-10 lg:min-h-[clamp(36rem,calc(100dvh-4rem),50rem)]">
          <div className="w-full max-w-2xl lg:w-[min(33rem,calc(46vw-3.5rem))]">
            <p className="mb-5 inline-flex [@media(width>=64rem)_and_(height<44rem)]:hidden animate-rise items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pr-4 pl-1.5 text-ui font-medium text-ink">
              <span className="flex size-7 items-center justify-center rounded-full bg-gold text-on-gold">
                <GraduationCap aria-hidden className="size-4" />
              </span>
              Student management system
            </p>
            <h1 className="text-[clamp(2.5rem,min(4.6vw,9.5dvh),4.75rem)] leading-[1.06] font-bold tracking-tight text-balance text-[var(--logo-name)] sm:max-lg:text-6xl">
              {title.split(" ").map((word, i) => (
                <span key={word}>
                  <span className="inline-block animate-rise" style={{ animationDelay: `${100 + i * 70}ms` }}>
                    {word === "results" ? (
                      <span className="relative inline-block">
                        <span
                          aria-hidden
                          className="absolute inset-x-0 bottom-[0.02em] h-[0.09em] origin-left animate-grow rounded-full bg-gold"
                          style={{ animationDelay: "1100ms" }}
                        />
                        {word}
                      </span>
                    ) : (
                      word
                    )}
                  </span>{" "}
                </span>
              ))}
            </h1>
            <p className="mt-6 animate-rise text-xl leading-8 text-pretty text-muted max-sm:text-lg max-sm:leading-7" style={{ animationDelay: "650ms" }}>
              Nexora is where students, teachers and administrators work together, from the first enrollment to the final
              mark.
            </p>
            <div className="mt-9 flex animate-rise flex-wrap gap-3" style={{ animationDelay: "750ms" }}>
              <Link
                href="/login"
                className="group inline-flex h-14 items-center gap-2.5 rounded-control bg-gold px-7 text-lg font-semibold text-on-gold transition-[transform,background-color,box-shadow] hover:-translate-y-0.5 hover:bg-gold-hover hover:shadow-float max-sm:px-5"
              >
                Sign in
                <ArrowRight aria-hidden className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <a
                href="#roles"
                className="inline-flex h-14 items-center rounded-control border border-line-strong bg-surface px-7 text-lg font-semibold text-ink transition-[transform,border-color,color] hover:-translate-y-0.5 hover:border-accent hover:text-accent max-sm:px-5"
              >
                See how it works
              </a>
            </div>
          </div>

          <div aria-hidden className="max-lg:hidden">
            <Message icon={CalendarClock} tone="gold" title="Due tomorrow" className="right-[19rem] bottom-14 [--depth:22px]" delay={950}>
              Database Systems, assignment 2
            </Message>
            <Message icon={Award} tone="teal" title="Your marks are published" className="top-9 right-52 [--depth:14px]" delay={1150}>
              Web Application Development
            </Message>
            <Message icon={Megaphone} tone="teal" title="New room this week" className="right-6 bottom-28 [--depth:30px]" delay={1350}>
              For everyone in batch 25.1
            </Message>
          </div>
        </div>
      </Depth>
    </section>
  );
}

// A light shape behind the text, round on the side of the text like the photo
function Curve({ className, rounding }: { className: string; rounding: string }) {
  return <div aria-hidden className={cx("absolute inset-y-0 right-0", className)} style={{ borderRadius: rounding }} />;
}

function Message({
  icon: Icon,
  tone,
  title,
  className,
  delay,
  children,
}: {
  icon: typeof Award;
  tone: AreaTone;
  title: string;
  className: string;
  // When it comes, in milliseconds
  delay: number;
  children: ReactNode;
}) {
  return (
    <div className={cx("depth absolute animate-rise", className)} style={{ animationDelay: `${delay}ms` }}>
      <div
        className="flex animate-hover items-center gap-3 rounded-panel bg-surface py-3 pr-5 pl-3 text-ink shadow-float transition-[scale] duration-300 hover:scale-108"
        style={{ animationDelay: `${delay * 2}ms` }}
      >
        <span className={cx("flex size-10 items-center justify-center rounded-control", tile[tone])}>
          <Icon className="size-5" />
        </span>
        <span>
          <span className="block text-sm font-semibold">{title}</span>
          <span className="block text-ui text-muted">{children}</span>
        </span>
      </div>
    </div>
  );
}
