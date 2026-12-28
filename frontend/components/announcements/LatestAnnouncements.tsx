"use client";

import { Megaphone } from "lucide-react";
import { HomePanel, HomeRow, RowIcon } from "@/components/home/HomePanel";
import { MoreLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import type { Announcement, Feed } from "@/lib/notifications";
import { AnnouncementInfo, announcementLook } from "./AnnouncementInfo";

const loadLatest = async () => (await read<Feed<Announcement>>("/api/announcements?limit=3")).items;

// For a home page: the three newest announcements.
export default function LatestAnnouncements() {
  const state = useLoad(loadLatest, "Announcements could not be loaded.");

  return (
    <HomePanel
      title="Announcements"
      icon={Megaphone}
      tone="rose"
      action={<MoreLink href="/dashboard/announcements">See all</MoreLink>}
      state={state}
      rowKey={(a) => a.id}
      empty="No announcements yet."
    >
      {(a) => (
        <HomeRow
          start={<RowIcon {...announcementLook(a)} />}
          href={`/dashboard/announcements/${a.id}`}
          title={a.title}
          detail={<AnnouncementInfo announcement={a} />}
        />
      )}
    </HomePanel>
  );
}
