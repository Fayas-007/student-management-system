"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { AnnouncementInfo } from "@/components/announcements/AnnouncementInfo";
import { AnnouncementSheet } from "@/components/announcements/AnnouncementSheet";
import { usePageCrumb } from "@/components/shell/Crumbs";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { api, read } from "@/lib/api";
import type { Announcement } from "@/lib/notifications";

export default function AnnouncementPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const {
    data: announcement,
    error,
    reload,
  } = useLoad(
    useCallback(() => read<Announcement>(`/api/announcements/${id}`), [id]),
    "The announcement could not be loaded."
  );

  const [editOpen, setEditOpen] = useState(false);
  const [editKey, setEditKey] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);

  usePageCrumb(announcement?.title);

  if (!announcement) {
    return error ? (
      <ErrorState title="This announcement is not available" message={error} onRetry={reload} />
    ) : (
      <div className="max-w-3xl space-y-3">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={announcement.title}
        description={<AnnouncementInfo announcement={announcement} />}
        actions={
          announcement.canEdit && (
            <>
              <Button
                onClick={() => {
                  setEditKey(editKey + 1);
                  setEditOpen(true);
                }}
              >
                Edit
              </Button>
              <Button onClick={() => setDeleteOpen(true)}>Delete</Button>
            </>
          )
        }
      />
      <div className="max-w-3xl">
        <Panel>
          <p className="p-6 text-base leading-7 max-md:p-4 break-words whitespace-pre-wrap text-ink">{announcement.body}</p>
        </Panel>

        {announcement.canEdit && (
          <>
            <AnnouncementSheet
              key={editKey}
              open={editOpen}
              onClose={() => setEditOpen(false)}
              editing={announcement}
              onSaved={() => {
                toast("Announcement saved");
                void reload();
              }}
            />
            <ConfirmDialog
              open={deleteOpen}
              onClose={() => setDeleteOpen(false)}
              title={`Delete "${announcement.title}"?`}
              confirmLabel="Delete announcement"
              onConfirm={async () => {
                await api(`/api/announcements/${id}`, { method: "DELETE" });
                toast("Announcement deleted");
                router.push("/dashboard/announcements");
              }}
            >
              It also disappears from the notifications of everyone who got it.
            </ConfirmDialog>
          </>
        )}
      </div>
    </>
  );
}
