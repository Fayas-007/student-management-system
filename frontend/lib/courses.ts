import { today } from "./format";
import type { MyCourse } from "./types";

// Running now or soon, and without a final grade.
export function isCurrent({ offering, grade }: MyCourse) {
  return !grade && offering.status === "OPEN" && (!offering.endDate || offering.endDate >= today());
}
