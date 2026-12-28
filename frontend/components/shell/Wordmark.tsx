import { GraduationCap } from "lucide-react";
import Link from "next/link";

export function Wordmark({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={compact ? "Nexora" : undefined}
      className="group inline-flex items-center gap-2.5 rounded-control text-xl font-semibold tracking-tight text-ink max-md:h-10"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-accent text-on-accent transition-transform duration-200 group-hover:-rotate-6">
        <GraduationCap aria-hidden className="size-5" />
      </span>
      {!compact && "Nexora"}
    </Link>
  );
}
