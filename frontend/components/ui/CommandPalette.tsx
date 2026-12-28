"use client";

import { Search, type LucideIcon } from "lucide-react";
import { KeyboardEvent, useId, useState } from "react";
import { cx } from "@/lib/cx";
import { matches } from "./Combobox";
import { Modal } from "./Modal";

export type Command = {
  id: string;
  label: string;
  // Shown after the label in grey, and searched too
  detail?: string;
  // Heading that it is listed under
  group: string;
  icon?: LucideIcon;
  // Other words that should find it
  keywords?: string;
  run: () => void;
};

export function CommandPalette({
  open,
  onClose,
  commands,
  placeholder,
  onQuery,
}: {
  open: boolean;
  onClose: () => void;
  commands: Command[];
  placeholder: string;
  // For commands that a server has to find
  onQuery?: (query: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} side="top" label="Search">
      <PaletteBody commands={commands} placeholder={placeholder} onClose={onClose} onQuery={onQuery} />
    </Modal>
  );
}

function PaletteBody({
  commands,
  placeholder,
  onClose,
  onQuery,
}: {
  commands: Command[];
  placeholder: string;
  onClose: () => void;
  onQuery?: (query: string) => void;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const found = commands.filter((c) => matches(`${c.label} ${c.detail ?? ""} ${c.keywords ?? ""}`, query.trim()));
  const groups = [...new Set(found.map((c) => c.group))];
  // In the order they are drawn, so that the arrow keys follow the screen.
  const ordered = groups.flatMap((group) => found.filter((c) => c.group === group));

  function run(command: Command) {
    onClose();
    command.run();
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];

    if (step && ordered.length) {
      e.preventDefault();
      const next = (active + step + ordered.length) % ordered.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && ordered[active]) {
      e.preventDefault();
      run(ordered[active]);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search aria-hidden className="size-4 shrink-0 text-muted" />
        <input
          data-autofocus
          role="combobox"
          aria-label={placeholder}
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={ordered[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            onQuery?.(e.target.value);
          }}
          onKeyDown={onKeyDown}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none"
        />
      </div>
      <div id={listId} role="listbox" aria-label="Results" className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
        {groups.map((group) => (
          <div key={group} role="group" aria-label={group}>
            <p aria-hidden className="px-2.5 pt-2 pb-1 text-xs text-muted">
              {group}
            </p>
            {ordered.map((command, i) => {
              if (command.group !== group) return null;
              const Icon = command.icon;

              return (
                <div
                  key={command.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(command)}
                  className={cx(
                    "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-sm",
                    i === active && "bg-wash"
                  )}
                >
                  {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted" />}
                  <span className="min-w-0 py-2 break-words">
                    {command.label}
                    {command.detail && <span className="ml-2 text-ui text-muted">{command.detail}</span>}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
        {ordered.length === 0 && (
          <p role="status" className="px-2.5 py-6 text-center text-sm text-muted">
            Nothing matches “{query}”
          </p>
        )}
      </div>
    </div>
  );
}
