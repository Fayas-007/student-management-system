import { statusLabel } from "@/lib/labels";
import { Badge } from "./Badge";

export function StatusBadge({ status }: { status: string }) {
  const { text, tone } = statusLabel(status);
  return <Badge tone={tone}>{text}</Badge>;
}
