"use client";

import { Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ReactNode, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { IconButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useIsNarrow } from "@/hooks/useMediaQuery";
import { useMenuCounts } from "@/hooks/useMenuCounts";
import { useMyName } from "@/hooks/useMyName";
import { setStoredValue, useStoredValue } from "@/hooks/useStoredValue";
import { cx } from "@/lib/cx";
import type { Role } from "@/lib/navigation";
import { AccountMenu } from "./AccountMenu";
import { CrumbProvider, PageCrumbs } from "./Crumbs";
import { PageSearch } from "./PageSearch";
import { SideNav } from "./SideNav";
import { TabBar } from "./TabBar";
import { TermCard } from "./TermCard";
import { ThemeSwitch } from "./ThemeSwitch";
import { Wordmark } from "./Wordmark";

const RAIL_KEY = "sidebar";

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  // In a small window the page needs the room: the menu shows only its icons, and the button
  // opens the whole menu over the page.
  const narrow = useIsNarrow();
  const collapsed = useStoredValue(RAIL_KEY) === "rail";
  const rail = narrow || collapsed;
  const counts = useMenuCounts(role);
  const { name, email } = useMyName(role);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <CrumbProvider>
      <a
        href="#content"
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-control bg-accent px-3.5 py-2 text-sm font-medium text-on-accent focus:translate-y-0"
      >
        Skip to content
      </a>

      <div className="flex min-h-dvh flex-1 bg-paper">
        <aside
          className={cx(
            "sticky top-0 z-30 flex h-dvh shrink-0 flex-col overflow-hidden border-r border-line bg-rail transition-[width] duration-200 max-md:hidden",
            rail ? "w-16" : "w-64"
          )}
        >
          <div className={cx("flex h-14 shrink-0 items-center border-b border-line", rail ? "justify-center" : "px-4")}>
            <Wordmark href="/dashboard" compact={rail} />
          </div>
          <SideNav role={role} counts={counts} rail={rail} />
          {!rail && <TermCard />}
          <div className={cx("shrink-0 border-t border-line", rail ? "flex justify-center py-3" : "p-2")}>
            <AccountMenu role={role} name={name} email={email} wide={!rail} />
          </div>
        </aside>

        <Modal open={drawerOpen} onClose={() => setDrawerOpen(false)} side="left" label="Menu">
          <div className="flex h-full flex-col bg-rail">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
              <Wordmark href="/dashboard" />
              <IconButton label="Close menu" onClick={() => setDrawerOpen(false)}>
                <X />
              </IconButton>
            </div>
            <SideNav role={role} counts={counts} onNavigate={() => setDrawerOpen(false)} />
            <TermCard />
          </div>
        </Modal>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface dark:bg-paper px-6 max-md:gap-0 max-md:px-2">
            <IconButton label="Open menu" onClick={() => setDrawerOpen(true)} className="md:hidden">
              <MenuIcon />
            </IconButton>
            <IconButton
              label={narrow ? "Open menu" : rail ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={narrow ? undefined : !rail}
              onClick={() => (narrow ? setDrawerOpen(true) : setStoredValue(RAIL_KEY, rail ? "full" : "rail"))}
              className="-ml-2 max-md:hidden"
            >
              {rail ? <PanelLeftOpen /> : <PanelLeftClose />}
            </IconButton>
            <div className="min-w-0 flex-1">
              <PageCrumbs role={role} />
            </div>
            <PageSearch role={role} />
            <NotificationBell />
            <ThemeSwitch />
            <div className="md:hidden">
              <AccountMenu role={role} name={name} email={email} />
            </div>
          </header>

          <main
            id="content"
            tabIndex={-1}
            className={cx(
              "min-w-0 flex-1 overflow-x-clip p-6 outline-none max-md:p-4",
              role === "STUDENT" && "max-md:pb-24"
            )}
          >
            {/* data-page: the parts of a page slide in, see globals.css. The pages choose their columns by this width (@lg, @2xl), not by the window. */}
            <div data-page className="@container">{children}</div>
          </main>
        </div>
      </div>

      {role === "STUDENT" && <TabBar />}
    </CrumbProvider>
  );
}
