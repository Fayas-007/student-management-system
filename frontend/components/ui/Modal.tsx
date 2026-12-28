"use client";

import { X } from "lucide-react";
import {
  FormEvent,
  ReactNode,
  SyntheticEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "@/lib/cx";
import { errorMessage } from "@/lib/errors";
import { Alert } from "./Alert";
import { Button, IconButton } from "./Button";

type Side = "center" | "top" | "left" | "right";

const sides: Record<Side, string> = {
  center:
    "m-auto w-[calc(100%-2rem)] max-w-md rounded-panel border border-line data-[state=open]:animate-open data-[state=closed]:animate-fade-out",
  top: "mx-auto mt-[12vh] mb-auto w-[calc(100%-2rem)] max-w-xl rounded-panel border border-line data-[state=open]:animate-open data-[state=closed]:animate-fade-out",
  left: "mr-auto h-dvh max-h-none w-[280px] border-r border-line data-[state=open]:animate-drawer-in data-[state=closed]:animate-drawer-out",
  right:
    "ml-auto h-dvh max-h-none w-full border-l border-line max-sm:max-w-none data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out",
};

type ModalProps = {
  open: boolean;
  onClose: () => void;
  side?: Side;
  // For a sheet with a lot to read
  wide?: boolean;
  role?: "dialog" | "alertdialog";
  label?: string;
  labelledBy?: string;
  children: ReactNode;
};

// The browser's own <dialog>: it traps the focus, closes on Escape and blocks the page behind.
export function Modal({ open, ...props }: ModalProps) {
  // Stays mounted after `open` turns false, until the closing animation ends.
  const [present, setPresent] = useState(open);

  if (open && !present) setPresent(true);
  if (!present) return null;

  return <OpenModal {...props} open={open} onGone={() => setPresent(false)} />;
}

function OpenModal({
  open,
  onClose,
  onGone,
  side = "center",
  wide,
  role,
  label,
  labelledBy,
  children,
}: ModalProps & { onGone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    const before = document.activeElement;

    dialog.showModal();
    // A frame later: in development React mounts everything twice, and the field would
    // lose the focus in between, which already counts as leaving it.
    const frame = requestAnimationFrame(() => {
      dialog.querySelector<HTMLElement>("[data-autofocus], [data-modal-body] :is(input, select, textarea)")?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      dialog.close();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  function onCancel(e: SyntheticEvent) {
    // File inputs inside the dialog send "cancel" events too.
    if (e.target !== ref.current) return;
    e.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      role={role}
      aria-label={label}
      aria-labelledby={labelledBy}
      data-state={open ? "open" : "closed"}
      onCancel={onCancel}
      onClose={(e) => {
        // The browser may close it without asking, for example on a second Escape.
        if (e.target === ref.current && !ref.current.open) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      onAnimationEnd={(e) => {
        if (e.target === ref.current && !open) onGone();
      }}
      className={cx("bg-surface p-0 text-ink shadow-float outline-none", sides[side], side === "right" && (wide ? "max-w-2xl" : "max-w-md"))}
    >
      {children}
    </dialog>
  );
}

// Slides in from the right. For short create and edit forms: pass onSubmit, and put a
// submit button in the footer.
export function Sheet({
  open,
  onClose,
  title,
  description,
  footer,
  onSubmit,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  onSubmit?: (form: HTMLFormElement) => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();

  const content = (
    <>
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line py-3 pr-3 pl-5">
        <div className="min-w-0 pt-1">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-ui text-muted">{description}</p>}
        </div>
        <IconButton label="Close" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div data-modal-body data-cascade className="flex-1 space-y-5 overflow-y-auto p-5">
        {children}
      </div>
      {footer && (
        <div className="flex shrink-0 justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>
      )}
    </>
  );

  return (
    <Modal open={open} onClose={onClose} side="right" wide={wide} labelledBy={titleId}>
      {onSubmit ? (
        <form
          noValidate
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            onSubmit(e.currentTarget);
          }}
          className="flex h-full flex-col"
        >
          {content}
        </form>
      ) : (
        <div className="flex h-full flex-col">{content}</div>
      )}
    </Modal>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  footer,
  role,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  role?: "dialog" | "alertdialog";
  children?: ReactNode;
}) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onClose} role={role} labelledBy={titleId}>
      <div className="p-5">
        <h2 id={titleId} className="text-base font-semibold break-words">
          {title}
        </h2>
        {children && (
          <div data-modal-body data-cascade className="mt-2 text-sm text-muted">
            {children}
          </div>
        )}
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </Modal>
  );
}

// Asks before something that can't be undone. Name the thing in the title:
// "Delete batch 25.1?". If onConfirm throws, the message is shown and the dialog stays open.
export function ConfirmDialog({
  open,
  onClose,
  title,
  children,
  confirmLabel,
  variant = "danger",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  variant?: "danger" | "primary";
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (busy) return;
    setError("");
    onClose();
  }

  async function confirm() {
    setBusy(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(errorMessage(e, "That did not work. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      role="alertdialog"
      title={title}
      footer={
        <>
          <Button data-autofocus onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant={variant} onClick={confirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
    </Dialog>
  );
}
