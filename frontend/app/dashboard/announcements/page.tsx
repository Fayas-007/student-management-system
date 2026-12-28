"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AnnouncementInfo, announcementLook } from "@/components/announcements/AnnouncementInfo";
import { AnnouncementSheet, type Audiences } from "@/components/announcements/AnnouncementSheet";
import { RowIcon } from "@/components/home/HomePanel";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useFeed } from "@/hooks/useFeed";
import { useLoad } from "@/hooks/useLoad";
import { useStoredValue } from "@/hooks/useStoredValue";
import { read } from "@/lib/api";
import { loadAnnouncements } from "@/lib/notifications";
import type { Batch, Offering } from "@/lib/types";

const intro: Record<string, string> = {
  ADMIN: "Post to everyone, to one course offering or to one batch.",
  TEACHER: "Post to the course offerings you teach, or to their batches.",
  STUDENT: "News for you, your courses and your batch.",
};

const grid = "grid grid-cols-1 gap-4 @4xl:grid-cols-2";

const loadPage = (before?: number) => loadAnnouncements({ before });

// Who this user may post to. A teacher may post to the batches of their own offerings.
async function loadAudiences(role: string): Promise<Audiences | null> {
  if (role !== "ADMIN" && role !== "TEACHER") return null;

  const offerings = await read<Offering[]>("/api/offerings");

  if (role === "ADMIN") {
    const batches = await read<Batch[]>("/api/batches");
    return {
      everyone: true,
      offerings,
      batches: batches.map((b) => ({ id: b.id, name: `${b.name} (${b.departmentName})` })),
    };
  }

  const names = new Map<number, string>();
  for (const o of offerings) {
    if (o.batchId !== null) names.set(o.batchId, o.batchName ?? "");
  }

  return {
    everyone: false,
    offerings,
    batches: [...names].map(([id, name]) => ({ id, name })),
  };
}

export default function AnnouncementsPage() {
  const toast = useToast();
  const role = useStoredValue("role") ?? "";
  const { items, setItems, hasMore, error, loadingMore, loadMore, reload } = useFeed(
    loadPage,
    "Announcements could not be loaded."
  );
  const audiences = useLoad(useCallback(() => loadAudiences(role), [role]));

  const [sheetOpen, setSheetOpen] = useState(false);
  // Changes each time the sheet opens, which gives an empty form.
  const [sheetKey, setSheetKey] = useState(0);

  return (
    <>
      <PageHeader
        title="Announcements"
        photo="windows"
        description={intro[role]}
        actions={
          role !== "STUDENT" && (
            <Button
              variant="primary"
              disabled={!audiences.data}
              onClick={() => {
                setSheetKey(sheetKey + 1);
                setSheetOpen(true);
              }}
            >
              New announcement
            </Button>
          )
        }
      />
      <div>
        {audiences.error && (
          <div className="mb-4">
            <Alert>{audiences.error}</Alert>
          </div>
        )}

        {!items && !error && (
          <div role="status" aria-label="Loading" className={grid}>
            <Skeleton className="h-36 rounded-panel" />
            <Skeleton className="h-36 rounded-panel" />
          </div>
        )}
        {!items && error && (
          <Panel>
            <ErrorState title="Announcements are not available" message={error} onRetry={reload} />
          </Panel>
        )}
        {items?.length === 0 && (
          <Panel>
            <EmptyState title="No announcements yet">
              {role === "STUDENT"
                ? "News for your courses and your batch shows up here."
                : "Post the first one. Everyone it is for gets a notification."}
            </EmptyState>
          </Panel>
        )}
        {items && items.length > 0 && (
          <ul aria-label="Announcements" className={grid}>
            {items.map((a) => (
              <li key={a.id} className="animate-rise">
                <Link
                  href={`/dashboard/announcements/${a.id}`}
                  className="group flex h-full gap-4 rounded-panel border border-line bg-surface p-4 text-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <RowIcon {...announcementLook(a)} />
                  <span className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold break-words group-hover:text-accent">{a.title}</h2>
                    <AnnouncementInfo announcement={a} />
                    <span className="mt-2 line-clamp-3 break-words whitespace-pre-wrap">{a.body}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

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

        {audiences.data && (
          <AnnouncementSheet
            key={sheetKey}
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            audiences={audiences.data}
            onSaved={(saved) => {
              setItems((old) => [saved, ...(old ?? [])]);
              toast("Announcement posted");
            }}
          />
        )}
      </div>
    </>
  );
}
