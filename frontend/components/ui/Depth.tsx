"use client";

import type { ComponentProps, PointerEvent } from "react";

// Follows the mouse. Parts inside with the class "depth" move a little, "tilt" and "lean" turn
// to it, and <Spot> is a light circle under it. See globals.css. Only the position goes to
// CSS, so nothing is drawn again by React. Touch and reduced motion leave everything in place.
export function Depth({ as: Tag = "div", ...props }: ComponentProps<"div"> & { as?: "div" | "section" | "article" }) {
  function onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;

    const { style } = e.currentTarget;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;

    // From -1 to 1, with 0 in the middle
    style.setProperty("--x", ((x / box.width) * 2 - 1).toFixed(3));
    style.setProperty("--y", ((y / box.height) * 2 - 1).toFixed(3));
    style.setProperty("--left", `${Math.round(x)}px`);
    style.setProperty("--top", `${Math.round(y)}px`);
    style.setProperty("--over", "1");
  }

  function onPointerLeave(e: PointerEvent<HTMLElement>) {
    for (const name of ["--x", "--y", "--over"]) e.currentTarget.style.setProperty(name, "0");
  }

  return <Tag {...props} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} />;
}

// The circle, behind the content of a <Depth>, which needs "relative" and "overflow-hidden".
export function Spot({ className = "bg-white/8" }: { className?: string }) {
  return <span aria-hidden className={`spot ${className}`} />;
}
