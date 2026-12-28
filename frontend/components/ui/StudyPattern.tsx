import { cx } from "@/lib/cx";

// Line drawings of books, pencils and rulers behind a header. It takes the text colour,
// so set a faint one: className="text-accent/15". The parent needs "relative", and
// "overflow-hidden" when the drawings move.
export function StudyPattern({ className, moving = false }: { className?: string; moving?: boolean }) {
  return (
    <div
      aria-hidden
      className={cx("pointer-events-none absolute inset-0 bg-current", moving && "-left-[300px]! animate-drift dark:animate-none", className)}
      style={{ mask: "url(/study-pattern.svg) right top / 300px 216px" }}
    />
  );
}
