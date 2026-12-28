"use client";

import { type AnimationEvent, useState } from "react";

// For a list whose rows slide in one after the other when it opens. After that new rows are
// there at once, so searching, sorting and new data stay calm. Put it on the list itself.
export function useEntrance(ready: boolean) {
  const [done, setDone] = useState(false);

  return {
    "data-cascade": ready && !done ? "" : undefined,
    onAnimationEnd: (e: AnimationEvent) => {
      if (e.target === e.currentTarget.lastElementChild) setDone(true);
    },
  };
}
