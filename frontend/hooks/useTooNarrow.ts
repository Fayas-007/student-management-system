"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

// True while the box is too narrow for the table inside it. The caller then shows the rows
// in another way, and the width that the table needed decides when it can come back.
export function useTooNarrow(box: RefObject<HTMLElement | null>, rows: unknown) {
  const needed = useRef(0);
  const [tooNarrow, setTooNarrow] = useState(false);

  useEffect(() => {
    if (!box.current) return;

    // The observer also runs once at the start, before the browser paints.
    const observer = new ResizeObserver(([{ target }]) => {
      const table = target.querySelector("table");
      // The table has a border of 1px on both sides.
      if (table) needed.current = table.offsetWidth + 2;
      setTooNarrow(target.clientWidth < needed.current);
    });

    observer.observe(box.current);
    return () => observer.disconnect();
  }, [box, rows]);

  return tooNarrow;
}
