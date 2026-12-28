"use client";

import { ComponentProps, RefObject, useEffectEvent, useLayoutEffect, useRef } from "react";
import { cx } from "@/lib/cx";

const GAP = 4;
const EDGE = 8;

// A floating box next to `anchor`, above everything else on the page (also above sheets).
// Closes on Escape and on a click outside. Render it only while it is open.
export function Popover({
  anchor,
  onClose,
  align = "start",
  matchWidth = false,
  className,
  onKeyDown,
  ...props
}: {
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  align?: "start" | "end";
  matchWidth?: boolean;
} & ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const box = ref.current!;
    const target = anchor.current;
    if (!target) return;

    function place() {
      const a = target!.getBoundingClientRect();
      if (matchWidth) box.style.width = `${a.width}px`;

      const width = box.offsetWidth;
      const height = box.offsetHeight;
      const left = align === "end" ? a.right - width : a.left;
      const below = a.bottom + GAP;
      const fitsBelow = below + height <= window.innerHeight - EDGE;
      const top = fitsBelow || a.top < window.innerHeight - a.bottom ? below : a.top - GAP - height;

      box.style.left = `${Math.max(EDGE, Math.min(left, document.documentElement.clientWidth - width - EDGE))}px`;
      box.style.top = `${Math.max(EDGE, top)}px`;
    }

    function onPointerDown(e: PointerEvent) {
      const node = e.target as Node;
      if (!box.contains(node) && !target!.contains(node)) close();
    }

    box.showPopover();
    place();

    // The box changes size while the user types in a combobox.
    const resized = new ResizeObserver(place);
    resized.observe(box);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      resized.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anchor, align, matchWidth]);

  return (
    <div
      {...props}
      ref={ref}
      popover="manual"
      onKeyDown={(e) => {
        onKeyDown?.(e);

        if (e.key === "Escape") {
          // Handled here, so that a sheet around it stays open.
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
      className={cx(
        "fixed inset-auto m-0 max-h-[min(22rem,calc(100dvh-1rem))] overflow-y-auto rounded-panel border border-line bg-surface p-1 text-ink shadow-float animate-fade-in",
        className
      )}
    />
  );
}
