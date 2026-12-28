"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { KeyboardEvent, ReactNode, useEffect, useId, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { IconButton } from "./Button";
import { Popover } from "./Popover";

export type MenuItem =
  | "separator"
  | {
      label: string;
      icon?: LucideIcon;
      danger?: boolean;
      disabled?: boolean;
      href?: string;
      onSelect?: () => void;
    };

type TriggerProps = {
  ref: React.RefObject<HTMLButtonElement | null>;
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string | undefined;
  onClick: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
};

export function Menu({
  items,
  header,
  label,
  align = "end",
  trigger,
}: {
  items: MenuItem[];
  header?: ReactNode;
  label: string;
  align?: "start" | "end";
  // Spread the props on a button.
  trigger: (props: TriggerProps) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  return (
    <>
      {trigger({
        ref: button,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": open ? id : undefined,
        onClick: () => setOpen(!open),
        onKeyDown: (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        },
      })}
      {open && (
        <Popover anchor={button} align={align} onClose={close} className="min-w-44">
          {header}
          <MenuList id={id} label={label} items={items} onClose={close} />
        </Popover>
      )}
    </>
  );
}

function MenuList({
  id,
  label,
  items,
  onClose,
}: {
  id: string;
  label: string;
  items: MenuItem[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function options() {
    return [
      ...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not([aria-disabled=true])") ?? []),
    ];
  }

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]:not([aria-disabled=true])")?.focus();
  }, []);

  function onKeyDown(e: KeyboardEvent) {
    const all = options();
    const at = all.indexOf(document.activeElement as HTMLElement);
    let next: HTMLElement | undefined;

    if (e.key === "ArrowDown") next = all[(at + 1) % all.length];
    else if (e.key === "ArrowUp") next = all[(at - 1 + all.length) % all.length];
    else if (e.key === "Home") next = all[0];
    else if (e.key === "End") next = all.at(-1);
    else if (e.key === "Tab") onClose();
    else if (/^\S$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
      // Typing a letter jumps to the next item that starts with it.
      next = [...all.slice(at + 1), ...all].find((o) =>
        o.textContent?.trim().toLowerCase().startsWith(e.key.toLowerCase())
      );
    }

    if (next) {
      e.preventDefault();
      next.focus();
    }
  }

  return (
    <div ref={ref} id={id} role="menu" aria-label={label} onKeyDown={onKeyDown}>
      {items.map((item, i) => {
        if (item === "separator") {
          return <div key={i} role="separator" className="-mx-1 my-1 border-t border-line" />;
        }

        const Icon = item.icon;
        const className = cx(
          "flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-sm whitespace-nowrap transition-colors max-md:h-10",
          "hover:bg-wash focus:bg-wash focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:opacity-55",
          item.danger ? "text-danger" : "text-ink"
        );
        const content = (
          <>
            {Icon && <Icon aria-hidden className={cx("size-4", !item.danger && "text-muted")} />}
            {item.label}
          </>
        );

        if (item.href && !item.disabled) {
          return (
            <Link key={i} role="menuitem" tabIndex={-1} href={item.href} onClick={onClose} className={className}>
              {content}
            </Link>
          );
        }

        return (
          <button
            key={i}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={item.disabled || undefined}
            onClick={() => {
              if (item.disabled) return;
              // Close first: focus goes back to the button, and from there a dialog can take it.
              onClose();
              item.onSelect?.();
            }}
            className={className}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

// The three dots at the end of a table row.
export function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  return (
    <Menu
      label={label}
      items={items}
      trigger={(props) => (
        <IconButton {...props} label={label}>
          <Ellipsis />
        </IconButton>
      )}
    />
  );
}
