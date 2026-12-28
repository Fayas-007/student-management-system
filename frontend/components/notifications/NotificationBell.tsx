"use client";

import { Bell, CheckCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, IconButton } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { Skeleton } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { useToast } from "@/components/ui/Toast";
import { errorMessage } from "@/lib/errors";
import {
  type AppNotification,
  countUnread,
  loadNotifications,
  markAllRead,
  markPageRead,
  onNotificationsChanged,
} from "@/lib/notifications";
import { NotificationItem } from "./NotificationItem";

const POLL_MS = 60_000;
const SHOWN = 8;

// Bell, unread count and the latest notifications. Put it on the page once: it polls.
export default function NotificationBell() {
  const pathname = usePathname();
  const toast = useToast();
  const button = useRef<HTMLSpanElement>(null);

  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState("");

  // A failed check keeps the last number. The next one tries again.
  const refresh = useCallback(async () => {
    try {
      setUnread(await countUnread());
    } catch {}
  }, []);

  // Every minute while the tab is visible, and when the user comes back to it.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    const stopListening = onNotificationsChanged(check);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      stopListening();
    };
  }, [refresh]);

  // Opening a page reads its notifications. This is also the first count.
  useEffect(() => {
    async function pageOpened() {
      try {
        await markPageRead(pathname);
      } catch {}

      await refresh();
    }

    void pageOpened();
  }, [pathname, refresh]);

  async function loadItems() {
    setError("");

    try {
      setItems((await loadNotifications({ limit: SHOWN })).items);
    } catch (e) {
      setError(errorMessage(e, "Notifications could not be loaded."));
    }
  }

  function toggle() {
    setOpen(!open);

    if (!open) {
      void loadItems();
      void refresh();
    }
  }

  function close() {
    setOpen(false);
    button.current?.querySelector("button")?.focus();
  }

  async function readAll() {
    try {
      await markAllRead();
      toast("All notifications are marked as read");
      await loadItems();
    } catch (e) {
      setError(errorMessage(e, "They could not be marked as read."));
    }
  }

  return (
    <span
      ref={button}
      // The popover only sees keys pressed inside it, and the focus stays on the button.
      onKeyDown={(e) => {
        if (open && e.key === "Escape") close();
      }}
      className="relative inline-flex"
    >
      <IconButton
        label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={toggle}
      >
        <Bell aria-hidden className="origin-top [button:hover>&]:animate-swing" />
      </IconButton>
      {unread > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 right-0 min-w-4.5 rounded-control bg-danger px-1 text-center text-[11px] leading-4.5 font-semibold text-on-accent tabular-nums"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}

      {open && (
        <Popover
          anchor={button}
          align="end"
          onClose={close}
          role="dialog"
          aria-label="Notifications"
          className="w-96 max-w-[calc(100%-1rem)] p-0!"
        >
          <div className="sticky top-0 flex min-h-12 items-center justify-between gap-3 border-b border-line bg-surface py-1 pr-2 pl-4">
            <h2 className="text-sm font-semibold">Notifications</h2>
            <Button variant="quiet" className="text-accent" disabled={unread === 0} onClick={readAll}>
              <CheckCheck aria-hidden className="size-4" />
              Mark all as read
            </Button>
          </div>

          {error && (
            <div className="p-3">
              <Alert>{error}</Alert>
            </div>
          )}
          {!items && !error && (
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          )}
          {items?.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-muted">No notifications yet.</p>
          )}
          <div className="divide-y divide-line">
            {items?.map((n) => (
              <NotificationItem key={n.id} notification={n} onOpen={() => setOpen(false)} />
            ))}
          </div>

          <div className="border-t border-line px-4 py-3 text-sm">
            <TextLink href="/dashboard/notifications" onClick={() => setOpen(false)}>
              See all notifications
            </TextLink>
          </div>
        </Popover>
      )}
    </span>
  );
}
