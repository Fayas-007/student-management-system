"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { ButtonLink } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/States";
import { useStoredValue } from "@/hooks/useStoredValue";
import { mayOpen, type Role } from "@/lib/navigation";

// To add a page to the menu, add it to lib/navigation.ts.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const token = useStoredValue("token");
  const role = useStoredValue("role");

  useEffect(() => {
    if (token === null) router.push("/login");
  }, [token, router]);

  if (!token || !role) {
    return (
      <div role="status" aria-label="Loading" className="flex min-h-dvh items-center justify-center text-muted">
        <Spinner className="size-5" />
      </div>
    );
  }

  return (
    <AppShell role={role as Role}>
      {mayOpen(role as Role, pathname) ? (
        // The lists read their filters from the address, which needs a Suspense around it.
        <Suspense>{children}</Suspense>
      ) : (
        <EmptyState
          title="This page is not for your account"
          action={<ButtonLink href="/dashboard">Go to home</ButtonLink>}
        >
          Your role has no access to it. Ask an administrator if you think it should.
        </EmptyState>
      )}
    </AppShell>
  );
}
