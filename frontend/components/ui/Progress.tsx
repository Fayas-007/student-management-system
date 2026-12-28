import { cx } from "@/lib/cx";

export function Progress({
  value,
  max = 100,
  label,
  className,
}: {
  value: number;
  max?: number;
  label: string;
  className?: string;
}) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cx("h-1.5 w-full overflow-hidden rounded-control bg-line", className)}
    >
      <div className="h-full origin-left animate-grow bg-accent transition-[width]" style={{ width: `${percent}%` }} />
    </div>
  );
}
