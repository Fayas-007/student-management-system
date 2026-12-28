"use client";

import { BellOff, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { NotificationItem } from "@/components/notifications/NotificationItem";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useFeed } from "@/hooks/useFeed";
import { errorMessage } from "@/lib/errors";
import { countUnread, loadNotifications, markAllRead, onNotificationsChanged } from "@/lib/notifications";

export default function NotificationsPage() {
  const toast = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unread, setUnread] = useState(0);

  const load = useCallback(
    (before?: number) => loadNotifications({ before, unread: unreadOnly }),
    [unreadOnly]
  );
  const { items, hasMore, error, loadingMore, loadMore, reload } = useFeed(
    load,
    "Notifications could not be loaded."
  );

  // Counted by the server: unread ones can be further down than the rows that are shown.
  const refreshCount = useCallback(async () => {
    try {
      setUnread(await countUnread());
    } catch {}
  }, []);

  useEffect(() => {
    async function first() {
      await refreshCount();
    }

    void first();
  }, [refreshCount]);

  // Also after "Mark all as read" in the bell
  useEffect(() =>
    onNotificationsChanged(() => {
      void refreshCount();
      void reload();
    })
  );

  async function readAll() {
    setSaving(true);

    try {
      await markAllRead();
      toast("All notifications are marked as read");
    } catch (e) {
      toast(errorMessage(e, "They could not be marked as read."), "danger");
    }

    setSaving(false);
  }

  return (
    <>
      <PageHeader title="Notifications" description="New work, marks, results and announcements." />
      <div className="max-w-3xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Checkbox checked={unreadOnly} onChange={setUnreadOnly}>
            Only unread
          </Checkbox>
          <Button variant="primary" loading={saving} disabled={unread === 0} onClick={readAll}>
            {!saving && <CheckCheck aria-hidden className="size-4" />}
            Mark all as read
          </Button>
        </div>

        <Panel>
          {!items && !error && (
            <div className="space-y-3 p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/5" />
            </div>
          )}
          {!items && error && (
            <ErrorState title="Notifications are not available" message={error} onRetry={reload} />
          )}
          {items?.length === 0 &&
            (unreadOnly ? (
              <EmptyState icon={BellOff} tone="blue" title="You have read everything" />
            ) : (
              <EmptyState icon={BellOff} tone="blue" title="No notifications yet">
                New assignments, marks, results and announcements show up here.
              </EmptyState>
            ))}
          <div className="divide-y divide-line">
            {items?.map((n) => <NotificationItem key={n.id} notification={n} />)}
          </div>
        </Panel>

        {items && error && (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        )}
        {hasMore && (
          <Button className="mt-4" loading={loadingMore} onClick={loadMore}>
            Show more
          </Button>
        )}
      </div>
    </>
  );
}
