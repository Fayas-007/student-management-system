"use client";

import { useEffect, useRef, useState } from "react";

// Plays the animations in a part of the page once, when it comes into view: put `ref` and
// `data-play={play}` on it, and "play-..." classes inside. Before that, and without
// JavaScript, the part shows its end state or waits below the fold.
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [play, setPlay] = useState<"wait" | "run">();

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setPlay(entry.isIntersecting ? "run" : "wait");
        if (entry.isIntersecting) observer.disconnect();
      },
      { threshold: 0.4 }
    );

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return { ref, play };
}
