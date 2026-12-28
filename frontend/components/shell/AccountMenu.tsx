"use client";

import { ChevronsUpDown, KeyRound, LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Menu, type MenuItem } from "@/components/ui/Menu";
import { useSheet } from "@/hooks/useSheet";
import { api, clearSession } from "@/lib/api";
import { cx } from "@/lib/cx";
import { roleLabels } from "@/lib/labels";
import type { Role } from "@/lib/navigation";
import { ChangePasswordSheet } from "./ChangePasswordSheet";

// The user, with the menu to log out. In the sidebar with the name, in the top bar of a
// phone only as an avatar.
export function AccountMenu({
  role,
  name,
  email,
  wide = false,
}: {
  role: Role;
  name: string;
  email: string;
  wide?: boolean;
}) {
  const router = useRouter();
  const password = useSheet();

  async function logOut() {
    const refreshToken = localStorage.getItem("refreshToken");

    if (refreshToken) {
      try {
        await api("/api/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // Ignore: we log out locally either way.
      }
    }

    clearSession();
    router.push("/login");
  }

  const items: MenuItem[] = [
    { label: "Change password", icon: KeyRound, onSelect: () => password.show() },
    { label: "Log out", icon: LogOut, onSelect: logOut },
  ];
  // Admins have no profile page.
  if (role !== "ADMIN") items.unshift({ label: "My profile", icon: User, href: "/dashboard/profile" });

  return (
    <>
      <Menu
        label="Account"
        align={wide ? "start" : "end"}
        items={items}
        header={
          <div className="-mx-1 -mt-1 mb-1 max-w-72 border-b border-line px-3.5 py-2.5 text-sm">
            <p className="truncate font-medium">{name}</p>
            <p className="truncate text-ui text-muted">{name === email ? roleLabels[role] : email}</p>
          </div>
        }
        trigger={(props) => (
          <button
            type="button"
            {...props}
            aria-label={`${name}, ${roleLabels[role]}, account menu`}
            className={cx(
              "group flex items-center transition-colors",
              wide
                ? "w-full gap-3 rounded-control p-2 text-left hover:bg-wash"
                : "size-9 shrink-0 justify-center rounded-full max-md:size-10"
            )}
          >
            <Avatar name={name} />
            {wide && (
              <>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-medium">{name}</span>
                  <span className="block text-xs text-muted">{roleLabels[role]}</span>
                </span>
                <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted" />
              </>
            )}
          </button>
        )}
      />
      <ChangePasswordSheet key={password.id} open={password.open} onClose={password.close} />
    </>
  );
}
