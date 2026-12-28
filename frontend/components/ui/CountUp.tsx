"use client";

import { useLayoutEffect, useRef } from "react";

const DURATION = 600;

// A number that counts up when it first shows. Screen readers and a reload get the final
// number, and it does not move when the device asks for less motion.
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useLayoutEffect(() => {
    // The text node that React made. Only its text changes, so React can still update it.
    const node = ref.current?.firstChild;
    const from = shown.current;
    if (!node || from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, (now - start) / DURATION));
      const eased = 1 - (1 - part) ** 3;
      shown.current = part === 1 ? value : Math.round(from + (value - from) * eased);
      node.nodeValue = String(shown.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });

    return () => {
      cancelAnimationFrame(frame);
      node.nodeValue = String(value);
    };
  }, [value]);

  return <span ref={ref}>{String(value)}</span>;
}
