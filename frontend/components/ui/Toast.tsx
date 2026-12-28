"use client";

import { X } from "lucide-react";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { IconButton } from "./Button";

// Drawn as one line, in a box of 24 by 24. Warnings and errors stay longer.
const looks = {
  ok: { title: "All done", mark: "M5 12.5l5 5L19.5 7", page: "bg-ok text-on-accent", word: "text-ok", ribbon: "bg-gold", seconds: 6 },
  warn: { title: "Please note", mark: "M12 4.5v9.5M12 19v.01", page: "bg-gold text-on-gold", word: "text-warn", ribbon: "bg-accent", seconds: 9 },
  danger: { title: "That did not work", mark: "M6.5 6.5l11 11M17.5 6.5l-11 11", page: "bg-danger text-on-accent", word: "text-danger", ribbon: "bg-gold", seconds: 12 },
};

type Toast = { id: number; tone: keyof typeof looks; text: string };
type Show = (text: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Show | null>(null);

// const toast = useToast(); toast("Batch added");  toast(message, "warn");  toast(message, "danger");
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast needs the ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  // One at a time: two below each other would cover the buttons at the top of a page.
  const [toast, setToast] = useState<Toast | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const show = useCallback<Show>((text, tone = "ok") => {
    setToast({ id: nextId.current++, tone, text });
  }, []);

  const dismiss = useCallback((id: number) => {
    setToast((shown) => (shown?.id === id ? null : shown));
  }, []);

  useEffect(() => {
    const box = region.current;
    if (!box || !toast) return;

    // Open it again each time, so that it is above a sheet that opened later.
    if (box.matches(":popover-open")) box.hidePopover();
    box.showPopover();
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      {/* At the top, over the bar with the search: the eye goes there first, and it covers no buttons of forms and sheets. */}
      <div
        ref={region}
        popover="manual"
        role="region"
        aria-label="Messages"
        aria-live="polite"
        className="pointer-events-none fixed inset-auto m-0 w-[calc(100%-2rem)] max-w-md overflow-visible border-0 bg-transparent p-0 top-3 left-1/2 -translate-x-1/2"
      >
        {toast && <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />}
      </div>
    </ToastContext>
  );
}

// A small booklet, like the folded pages of the logo: the coloured page comes in, the page
// with the text folds out of it, and a line draws the mark. It closes the same way.
function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [held, setHeld] = useState(false);
  const [closing, setClosing] = useState(false);
  const { title, mark, page, word, ribbon, seconds } = looks[toast.tone];

  // The time stops while the pointer or the focus is on the message.
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => setClosing(true), seconds * 1000);
    return () => clearTimeout(timer);
  }, [held, seconds]);

  return (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onAnimationEnd={(e) => {
        if (closing && e.target === e.currentTarget) onDismiss(toast.id);
      }}
      data-closing={closing || undefined}
      className="toast pointer-events-auto relative flex text-ink"
    >
      <span aria-hidden className={cx("toast-ribbon absolute -bottom-2 left-3.5 h-6 w-3", ribbon)} />
      <span aria-hidden className={cx("toast-cover relative flex w-16 shrink-0 items-center justify-center", page)}>
        <svg viewBox="0 0 24 24" className="size-8 fill-none stroke-current" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round">
          <path d={mark} pathLength={100} className="toast-mark" />
        </svg>
      </span>
      <div className="toast-page -ml-px flex min-w-0 flex-1 items-center gap-2 bg-surface py-4 dark:bg-wash pr-2 pl-5">
        <div className="min-w-0 flex-1">
          <p className={cx("text-base font-semibold", word)}>{title}</p>
          <p className="text-sm break-words">{toast.text}</p>
        </div>
        <IconButton label="Dismiss" onClick={() => setClosing(true)}>
          <X />
        </IconButton>
      </div>
    </div>
  );
}
