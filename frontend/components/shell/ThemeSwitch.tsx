"use client";

import { Moon, Sun } from "lucide-react";
import { flushSync } from "react-dom";
import { IconButton } from "@/components/ui/Button";
import { setStoredValue, useStoredValue } from "@/hooks/useStoredValue";
import { applyTheme } from "@/lib/theme";

// Light or dark. The page fades from one to the other where the browser can do that.
export function ThemeSwitch() {
  const dark = useStoredValue("theme") === "dark";
  const Icon = dark ? Sun : Moon;

  function change() {
    function apply() {
      flushSync(() => setStoredValue("theme", dark ? "light" : "dark"));
      applyTheme();
    }

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) apply();
    else document.startViewTransition(apply);
  }

  return (
    <IconButton label={dark ? "Light mode" : "Dark mode"} onClick={change}>
      <Icon key={dark ? "sun" : "moon"} className="animate-turn transition-[scale,rotate]! [button:hover>&]:rotate-30" />
    </IconButton>
  );
}
