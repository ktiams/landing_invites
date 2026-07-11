import { Badge } from "@/components/ui/badge";
import type { Dictionary } from "@/lib/i18n";

type EventStatus = keyof Dictionary["events"]["status"];

const STATUS_VARIANT: Record<EventStatus, "sage" | "gold" | "blush" | "lavender" | "outline" | "solid"> = {
  draft: "outline",
  checkout_pending: "gold",
  paid: "lavender",
  published: "sage",
  completed: "solid",
  cancelled: "blush",
  deletion_pending: "blush",
};

export function EventStatusBadge({ status, dict }: { status: string; dict: Dictionary }) {
  const key = (status in dict.events.status ? status : "draft") as EventStatus;
  return <Badge variant={STATUS_VARIANT[key]}>{dict.events.status[key]}</Badge>;
}
