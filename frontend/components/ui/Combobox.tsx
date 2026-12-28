"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { KeyboardEvent, useId, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { useFieldProps } from "./Field";
import { controlClass } from "./Input";
import { Popover } from "./Popover";

export type Option = { value: string; label: string; detail?: string };

const LIMIT = 50;

export function matches(text: string, query: string) {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

// A select with search, for long lists such as students or courses.
export function Combobox({
  options,
  value,
  onChange,
  onBlur,
  placeholder,
  emptyText = "Nothing matches",
  disabled,
}: {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
}) {
  const field = useFieldProps();
  const listId = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);
  const found = options.filter((o) => matches(`${o.label} ${o.detail ?? ""}`, query.trim()));
  const shown = found.slice(0, LIMIT);

  function start() {
    if (open) return;
    setQuery("");
    setActive(Math.max(0, options.slice(0, LIMIT).findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function pick(option: Option) {
    onChange(option.value);
    setOpen(false);
  }

  function move(to: number) {
    setActive(to);
    document.getElementById(`${listId}-${to}`)?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        start();
      }
      return;
    }

    if (e.key === "ArrowDown" && shown.length) {
      e.preventDefault();
      move((active + 1) % shown.length);
    } else if (e.key === "ArrowUp" && shown.length) {
      e.preventDefault();
      move((active - 1 + shown.length) % shown.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape") {
      // Only closes the list. A sheet around it stays open.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div ref={anchor} className="relative">
      <input
        {...field}
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={open && selected ? selected.label : placeholder}
        value={open ? query : (selected?.label ?? "")}
        onClick={start}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          setActive(0);
        }}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
        onKeyDown={onKeyDown}
        className={cx(controlClass, "h-9 truncate pr-9 pl-3 max-md:h-10")}
      />
      <ChevronsUpDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
      />
      {open && (
        <Popover anchor={anchor} matchWidth onClose={() => setOpen(false)}>
          <ul id={listId} role="listbox" aria-label="Options">
            {shown.map((option, i) => (
              <li
                key={option.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={option.value === value}
                // Keeps the focus in the input, so that blur does not close the list first.
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => setActive(i)}
                onClick={() => pick(option)}
                className={cx(
                  "flex min-h-9 cursor-pointer items-center gap-2 rounded-control px-2.5 py-1.5 text-sm max-md:min-h-10",
                  i === active && "bg-wash"
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{option.label}</span>
                  {option.detail && (
                    <span className="block text-ui break-words text-muted">{option.detail}</span>
                  )}
                </span>
                {option.value === value && <Check aria-hidden className="size-4 shrink-0 text-accent" />}
              </li>
            ))}
          </ul>
          {found.length === 0 && <p className="px-2.5 py-2 text-sm text-muted">{emptyText}</p>}
          {found.length > LIMIT && (
            <p className="px-2.5 py-2 text-ui text-muted">
              Showing {LIMIT} of {found.length}. Type to narrow the list.
            </p>
          )}
        </Popover>
      )}
    </div>
  );
}
