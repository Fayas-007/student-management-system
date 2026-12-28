"use client";

import { Bell, BellOff } from "lucide-react";
import { useCallback, useState } from "react";
import { NotificationItem } from "@/components/notifications/NotificationItem";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useFeed } from "@/hooks/useFeed";
import { errorMessage } from "@/lib/errors";
import { loadNotifications, markAllRead } from "@/lib/notifications";

export default function NotificationsPage() {
  const toast = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    (before?: number) => loadNotifications({ before, unread: unreadOnly }),
    [unreadOnly]
  );
  const { items, hasMore, error, loadingMore, loadMore, reload } = useFeed(
    load,
    "Notifications could not be loaded."
  );

  async function readAll() {
    setSaving(true);

    try {
      await markAllRead();
      await reload();
    } catch (e) {
      toast(errorMessage(e, "They could not be marked as read."), "danger");
    }

    setSaving(false);
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        icon={Bell}
        tone="blue"
        description="New work, marks, results and announcements."
        actions={
          <Button loading={saving} disabled={!items?.some((n) => !n.read)} onClick={readAll}>
            Mark all as read
          </Button>
        }
      />
      <div className="max-w-3xl">
        <div className="mb-3">
          <Checkbox checked={unreadOnly} onChange={setUnreadOnly}>
            Only unread
          </Checkbox>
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
            Show older
          </Button>
        )}
      </div>
    </>
  );
}
