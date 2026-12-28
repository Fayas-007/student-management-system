"use client";

import { KeyboardEvent, ReactNode, useId, useRef } from "react";
import { cx } from "@/lib/cx";

export type Tab<K extends string> = { key: K; label: string; count?: number };

export function Tabs<K extends string>({
  label,
  tabs,
  value,
  onChange,
  children,
}: {
  // Names the set of tabs for screen readers.
  label: string;
  tabs: Tab<K>[];
  value: K;
  onChange: (key: K) => void;
  // The content of the open tab.
  children: ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);

  function onKeyDown(e: KeyboardEvent) {
    const at = tabs.findIndex((t) => t.key === value);
    const next = {
      ArrowRight: (at + 1) % tabs.length,
      ArrowLeft: (at - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];

    if (next === undefined) return;

    e.preventDefault();
    onChange(tabs[next].key);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  }

  return (
    <div>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex gap-5 overflow-x-auto border-b border-line"
      >
        {tabs.map((tab) => {
          const active = tab.key === value;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`${id}-${tab.key}`}
              aria-selected={active}
              aria-controls={`${id}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.key)}
              className={cx(
                "relative h-10 shrink-0 text-sm font-medium transition-colors focus-visible:-outline-offset-2",
                // The line under the open tab grows from its middle.
                "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent after:transition-transform after:duration-300",
                active ? "text-ink" : "text-muted after:scale-x-0 hover:text-ink"
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="ml-1.5 font-normal text-muted">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`} className="pt-5">
        <div key={value} className="animate-slide">
          {children}
        </div>
      </div>
    </div>
  );
}
