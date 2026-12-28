import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { type AreaTone, text } from "@/lib/tones";

// A ring with one or more parts, and something in the middle. The numbers must also be
// written next to it: the ring itself is hidden from screen readers.
export function Ring({
  parts,
  max,
  size = 96,
  onCover,
  children,
}: {
  parts: { value: number; tone: AreaTone }[];
  max: number;
  size?: number;
  // On a strong colour the ring is gold
  onCover?: boolean;
  children?: ReactNode;
}) {
  const share = (value: number) => (max > 0 ? Math.min(100, (value / max) * 100) : 0);
  const shown = parts.filter((part) => part.value > 0);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg aria-hidden viewBox="0 0 36 36" className="size-full -rotate-90">
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="4" className={onCover ? "stroke-white/25" : "stroke-wash"} />
        {shown.map((part, i) => {
          const before = shown.slice(0, i).reduce((total, p) => total + share(p.value), 0);
          // A thin gap between the parts
          const gap = shown.length > 1 ? 1.5 : 0;
          // A little more than all of it, or a full ring shows a line where it closes
          const length = share(part.value) === 100 ? 101 : Math.max(0.5, share(part.value) - gap);

          return (
            <circle
              key={part.tone}
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              pathLength={100}
              strokeDasharray={`${length} 100`}
              strokeDashoffset={-before}
              className={cx("animate-draw", onCover ? "text-gold" : text[part.tone])}
              style={{ animationDelay: `${150 + i * 120}ms` }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
