"use client";

import { useCallback } from "react";
import { read } from "@/lib/api";
import { fullName } from "@/lib/labels";
import type { Role } from "@/lib/navigation";
import { useLoad } from "./useLoad";
import { useStoredValue } from "./useStoredValue";

// The name of the user, or the email until it is loaded. Administrators have no profile,
// so for them it stays the email.
export function useMyName(role: Role) {
  const email = useStoredValue("email") ?? "";
  const { data } = useLoad(
    useCallback(async () => {
      if (role === "ADMIN") return "";
      return fullName(await read(role === "TEACHER" ? "/api/teachers/me" : "/api/students/me"));
    }, [role])
  );

  return { name: data || email, email };
}
