"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Command, CommandPalette } from "@/components/ui/CommandPalette";
import { useRecordSearch } from "@/hooks/useRecordSearch";
import { navigationFor, type Role } from "@/lib/navigation";

// The search in the top bar, also opened with Ctrl+K. It finds pages, and the people,
// courses and batches that the user may see.
export function PageSearch({ role }: { role: Role }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const records = useRecordSearch(role, query);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // Not on top of an open sheet or dialog.
        if (!document.querySelector("dialog:modal")) setOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const commands: Command[] = navigationFor(role).flatMap((group) =>
    group.items.map((item) => ({
      id: item.href,
      label: item.label,
      group: "Pages",
      icon: item.icon,
      keywords: `${item.keywords ?? ""} ${group.label ?? ""}`,
      run: () => router.push(item.href),
    }))
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="Control+K"
        className="flex h-9 items-center gap-2 rounded-control text-sm text-muted transition-colors max-md:size-10 max-md:justify-center max-md:hover:bg-wash md:w-56 md:border md:border-line-strong md:bg-surface md:px-3 md:hover:border-subtle"
      >
        <Search aria-hidden className="size-4 shrink-0 max-md:size-4.5" />
        <span className="flex-1 text-left max-md:sr-only">Search</span>
        <kbd aria-hidden className="font-sans text-xs max-md:hidden">Ctrl K</kbd>
      </button>
      <CommandPalette
        open={open}
        onClose={() => {
          setOpen(false);
          setQuery("");
        }}
        onQuery={setQuery}
        commands={[
          ...commands,
          ...records.map(({ href, ...record }) => ({ ...record, id: href, run: () => router.push(href) })),
        ]}
        placeholder={role === "STUDENT" ? "Find a page or a course" : "Find a page, a person or a course"}
      />
    </>
  );
}
