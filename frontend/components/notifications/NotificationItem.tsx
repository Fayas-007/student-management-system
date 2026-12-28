import { Award, CalendarClock, CircleCheck, FileText, type LucideIcon, Megaphone, UserPlus } from "lucide-react";
import Link from "next/link";
import { RowIcon } from "@/components/home/HomePanel";
import { Badge } from "@/components/ui/Badge";
import { cx } from "@/lib/cx";
import { formatDateTime } from "@/lib/format";
import { type AppNotification, markRead } from "@/lib/notifications";
import type { AreaTone } from "@/lib/tones";

const look: Record<AppNotification["type"], { icon: LucideIcon; tone: AreaTone }> = {
  ASSIGNMENT_POSTED: { icon: FileText, tone: "orange" },
  DUE_SOON: { icon: CalendarClock, tone: "rose" },
  GRADED: { icon: CircleCheck, tone: "teal" },
  RESULT_PUBLISHED: { icon: Award, tone: "violet" },
  ANNOUNCEMENT: { icon: Megaphone, tone: "blue" },
  ACCOUNT_WAITING: { icon: UserPlus, tone: "blue" },
};

// One row, in the bell and on the notifications page.
export function NotificationItem({ notification: n, onOpen }: { notification: AppNotification; onOpen?: () => void }) {
  function open() {
    if (!n.read) void markRead(n.id).catch(() => {});
    onOpen?.();
  }

  return (
    <Link
      href={n.link ?? "/dashboard/notifications"}
      onClick={open}
      className="flex gap-3 px-4 py-3 text-sm transition-colors -outline-offset-2 hover:bg-wash"
    >
      <RowIcon {...look[n.type]} />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className={cx("min-w-0 break-words text-ink", !n.read && "font-semibold")}>
            {n.type === "ANNOUNCEMENT" && "Announcement: "}
            {n.title}
          </span>
          {!n.read && <Badge tone="accent">New</Badge>}
        </span>
        {n.body && <span className="mt-0.5 line-clamp-2 break-words text-muted">{n.body}</span>}
        <time dateTime={n.createdAt} className="mt-1 block text-xs text-muted">
          {formatDateTime(n.createdAt)}
        </time>
      </span>
    </Link>
  );
}
