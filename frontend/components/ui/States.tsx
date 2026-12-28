import { CloudOff, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { AreaTone } from "@/lib/tones";
import { Button } from "./Button";
import { EmptyArt } from "./EmptyArt";
import { StudyPattern } from "./StudyPattern";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-control bg-line", className)} />;
}

function State({
  art,
  title,
  children,
  action,
  role,
}: {
  art: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  role?: "alert";
}) {
  return (
    <div role={role} className="relative flex flex-col items-center overflow-hidden rounded-panel px-6 py-12 text-center">
      <StudyPattern className="text-ink/4 dark:hidden" />
      {art}
      <p className="relative font-medium text-ink">{title}</p>
      {children && <div className="relative mt-1 max-w-sm text-sm text-muted">{children}</div>}
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  );
}

// Say what is missing in the title, and what to do next in the text. The picture is the
// icon of the page, unless the list is about something else.
export function EmptyState({
  icon,
  tone,
  ...props
}: {
  icon?: LucideIcon;
  tone?: AreaTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return <State art={<EmptyArt icon={icon} tone={tone} />} {...props} />;
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <State
      role="alert"
      art={
        <span className="relative mb-4 flex size-12 items-center justify-center rounded-panel bg-danger-soft text-danger">
          <CloudOff aria-hidden className="size-6" />
        </span>
      }
      title={title}
      action={onRetry && <Button onClick={onRetry}>Try again</Button>}
    >
      {message}
    </State>
  );
}
