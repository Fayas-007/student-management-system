import { cx } from "@/lib/cx";
import { tile, toneOf } from "@/lib/tones";

// Initials of a name, or the first letter of an email, in a colour that stays with the name. The name should also be
// written next to it, so the avatar itself is hidden from screen readers.
export function Avatar({ name, className }: { name: string; className?: string }) {
  const words = name.split("@")[0].trim().split(/\s+/);
  const initials = (words[0]?.charAt(0) ?? "") + (words.length > 1 ? words.at(-1)!.charAt(0) : "");

  return (
    <span
      aria-hidden
      className={cx(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-current/20 text-xs font-semibold transition-[scale] duration-200 group-hover:scale-112",
        tile[toneOf(name)],
        className
      )}
    >
      {initials.toUpperCase()}
    </span>
  );
}
