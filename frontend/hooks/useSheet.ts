"use client";

import { useState } from "react";

// The open state of a sheet or dialog, and the row it is about (null for a new one).
// Give the sheet key={sheet.id}, so that it starts fresh each time it opens. The item
// stays set while the sheet closes, so its text does not change during the animation.
export function useSheet<T>() {
  const [state, setState] = useState<{ open: boolean; item: T | null; id: number }>({
    open: false,
    item: null,
    id: 0,
  });

  return {
    ...state,
    show: (item: T | null = null) => setState((s) => ({ open: true, item, id: s.id + 1 })),
    close: () => setState((s) => ({ ...s, open: false })),
  };
}
