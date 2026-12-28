import { BookOpen, Layers, type LucideIcon, Megaphone } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import type { Announcement } from "@/lib/notifications";

export function AnnouncementInfo({ announcement: a }: { announcement: Announcement }) {
  return (
    <span className="block text-xs text-muted">
      {a.audience}, by {a.authorName},{" "}
      <time dateTime={a.createdAt}>{formatDateTime(a.createdAt)}</time>
    </span>
  );
}

// The icon says who it is for: one course, one batch or everyone.
export function announcementLook(a: Announcement): { icon: LucideIcon } {
  if (a.offeringId !== null) return { icon: BookOpen };
  if (a.batchId !== null) return { icon: Layers };
  return { icon: Megaphone };
}
