import type { Role } from "@/lib/navigation";
import { useStoredValue } from "./useStoredValue";

// The role of the signed-in user. The dashboard layout has checked that there is one.
export function useRole() {
  return useStoredValue("role") as Role | undefined;
}
