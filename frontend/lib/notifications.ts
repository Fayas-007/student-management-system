import { api } from "@/lib/api";

// Newest first. For the next page, send the id of the last item as "before".
export type Feed<T> = {
  items: T[];
  hasMore: boolean;
};

export type AppNotification = {
  id: number;
  type: "ASSIGNMENT_POSTED" | "DUE_SOON" | "GRADED" | "RESULT_PUBLISHED" | "ANNOUNCEMENT" | "ACCOUNT_WAITING";
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type Announcement = {
  id: number;
  title: string;
  body: string;
  offeringId: number | null;
  batchId: number | null;
  // "Everyone", "CS101 Programming (Term 1)" or "Batch 25.1".
  audience: string;
  authorName: string;
  createdAt: string;
  canEdit: boolean;
};

const CHANGED = "nexora:notifications-changed";

// Tells the bell that something was read, so its number is right at once.
function changed() {
  window.dispatchEvent(new Event(CHANGED));
}

export function onNotificationsChanged(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

export async function markRead(id: number) {
  await api(`/api/notifications/${id}/read`, { method: "PUT" });
  changed();
}

export async function markAllRead() {
  await api("/api/notifications/read-all", { method: "PUT" });
  changed();
}

// Someone who opened the page has seen what its notifications are about.
export async function markPageRead(path: string) {
  await api(`/api/notifications/read-all?link=${encodeURIComponent(path)}`, { method: "PUT" });
}

export async function countUnread() {
  const { count } = await api<{ count: number }>("/api/notifications/unread-count");
  return count;
}

export function loadNotifications(options: { limit?: number; before?: number; unread?: boolean }) {
  const query = new URLSearchParams({ limit: String(options.limit ?? 20) });

  if (options.before) query.set("before", String(options.before));
  if (options.unread) query.set("unread", "true");

  return api<Feed<AppNotification>>(`/api/notifications?${query}`);
}

export function loadAnnouncements(options: { limit?: number; before?: number }) {
  const query = new URLSearchParams({ limit: String(options.limit ?? 20) });

  if (options.before) query.set("before", String(options.before));

  return api<Feed<Announcement>>(`/api/announcements?${query}`);
}
