"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { navigationFor, type Role } from "@/lib/navigation";
import { Wordmark } from "./Wordmark";

type Named = { path: string; label: string } | null;

const CrumbContext = createContext<{ named: Named; setNamed: (named: Named) => void } | null>(null);

export function CrumbProvider({ children }: { children: ReactNode }) {
  const [named, setNamed] = useState<Named>(null);

  return <CrumbContext value={{ named, setNamed }}>{children}</CrumbContext>;
}

// For a page about one thing: shows its name at the end of the breadcrumbs.
// usePageCrumb(batch?.name)
export function usePageCrumb(label: string | undefined) {
  const path = usePathname();
  const setNamed = useContext(CrumbContext)?.setNamed;

  useEffect(() => {
    if (label) setNamed?.({ path, label });
  }, [path, label, setNamed]);
}

export function PageCrumbs({ role }: { role: Role }) {
  const pathname = usePathname();
  const named = useContext(CrumbContext)?.named;

  const items = navigationFor(role).flatMap((group) => group.items);
  const home = items.find((item) => item.href === "/dashboard");
  const section = items.find(
    (item) => item !== home && (pathname === item.href || pathname.startsWith(`${item.href}/`))
  );

  const crumbs: Crumb[] = home ? [{ label: home.label, href: home.href }] : [];
  if (section) crumbs.push({ label: section.label, href: section.href });
  if (section && pathname !== section.href) {
    crumbs.push({ label: named?.path === pathname ? named.label : "Details" });
  }

  // Phones have no room for the whole path: a link back on a detail page, else the name.
  const parent = crumbs.length > 2 ? crumbs.at(-2) : undefined;

  return (
    <>
      <div className="max-md:hidden">
        <Breadcrumbs items={crumbs} />
      </div>
      <div className="md:hidden">
        {parent?.href ? (
          <Link href={parent.href} className="inline-flex h-10 items-center gap-1 rounded-control text-sm font-medium">
            <ChevronLeft aria-hidden className="size-4.5 text-muted" />
            {parent.label}
          </Link>
        ) : (
          <Wordmark href="/dashboard" />
        )}
      </div>
    </>
  );
}
