"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { IconButton } from "./Button";

type Toast = { id: number; tone: "ok" | "danger"; text: string };
type Show = (text: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Show | null>(null);

// const toast = useToast(); toast("Batch added");  toast(message, "danger");
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast needs the ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const region = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const show = useCallback<Show>((text, tone = "ok") => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, tone, text }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const box = region.current;
    if (!box || toasts.length === 0) return;

    // Open it again each time, so that it is above a sheet that opened later.
    if (box.matches(":popover-open")) box.hidePopover();
    box.showPopover();
  }, [toasts]);

  return (
    <ToastContext value={show}>
      {children}
      {/* Bottom center, and on phones over the top bar: there it does not cover the buttons of forms and sheets. */}
      <div
        ref={region}
        popover="manual"
        role="region"
        aria-label="Messages"
        aria-live="polite"
        className="pointer-events-none fixed inset-auto m-0 w-[calc(100%-2rem)] max-w-sm space-y-2 overflow-visible border-0 bg-transparent p-0 max-md:top-1.5 max-md:right-4 md:bottom-4 md:left-1/2 md:-translate-x-1/2"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [held, setHeld] = useState(false);
  const Icon = toast.tone === "ok" ? CircleCheck : CircleAlert;

  // Errors stay longer. The time stops while the pointer or the focus is on the message.
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => onDismiss(toast.id), toast.tone === "ok" ? 5000 : 10000);
    return () => clearTimeout(timer);
  }, [held, toast, onDismiss]);

  return (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="pointer-events-auto flex items-start gap-2.5 rounded-panel border border-line bg-surface py-1.5 pr-1.5 pl-3.5 text-sm text-ink shadow-float animate-fade-in"
    >
      <Icon
        aria-hidden
        className={toast.tone === "ok" ? "mt-2.5 size-4 shrink-0 text-ok" : "mt-2.5 size-4 shrink-0 text-danger"}
      />
      <p className="min-w-0 flex-1 py-2 break-words">{toast.text}</p>
      <IconButton label="Dismiss" onClick={() => onDismiss(toast.id)}>
        <X />
      </IconButton>
    </div>
  );
}
