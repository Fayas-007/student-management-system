"use client";

import { useEffect } from "react";

import { wakeServer } from "@/lib/api";

/** Starts a sleeping server while the visitor is still reading. Shows nothing. */
export function WakeServer() {
  useEffect(wakeServer, []);

  return null;
}
