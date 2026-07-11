"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const addSchema = z.object({
  eventId: z.uuid(),
  category: z.string().trim().min(1).max(40),
  label: z.string().trim().min(2).max(160),
  /** Decimal string in USD, e.g. "1250.50" */
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,7}([.,]\d{1,2})?$/),
});

export type CostActionResult = { ok: boolean; error?: string };

async function auditCostChange(
  actorUserId: string,
  eventId: string,
  action: "cost.created" | "cost.deleted",
  data: Record<string, unknown>,
) {
  const admin = createAdminClient();
  const { data: event } = await admin.from("events").select("host_id").eq("id", eventId).single();
  await admin.from("audit_logs").insert({
    actor_user_id: actorUserId,
    host_id: event?.host_id ?? null,
    event_id: eventId,
    action,
    target_type: "event_cost_item",
    data,
  });
}

export async function addCostItem(formData: FormData): Promise<CostActionResult> {
  const parsed = addSchema.safeParse({
    eventId: formData.get("eventId"),
    category: formData.get("category"),
    label: formData.get("label"),
    amount: formData.get("amount"),
  });
  if (!parsed.success) return { ok: false, error: "invalid" };
  const input = parsed.data;
  const amountCents = Math.round(parseFloat(input.amount.replace(",", ".")) * 100);

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  // RLS (costs_event_members) rejects writes for non-members.
  const { error, data } = await supabase
    .from("event_cost_items")
    .insert({
      event_id: input.eventId,
      category: input.category,
      label: input.label,
      amount_cents: amountCents,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "generic" };

  await auditCostChange(user.id, input.eventId, "cost.created", {
    cost_item_id: data.id,
    category: input.category,
    label: input.label,
    amount_cents: amountCents,
  });

  revalidatePath(`/dashboard/events/${input.eventId}/costs`);
  return { ok: true };
}

export async function removeCostItem(eventId: string, itemId: string): Promise<CostActionResult> {
  if (!z.uuid().safeParse(eventId).success || !z.uuid().safeParse(itemId).success) {
    return { ok: false, error: "invalid" };
  }
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: removed } = await supabase
    .from("event_cost_items")
    .delete()
    .eq("id", itemId)
    .eq("event_id", eventId)
    .select("category, label, amount_cents")
    .maybeSingle();
  if (!removed) return { ok: false, error: "generic" };

  await auditCostChange(user.id, eventId, "cost.deleted", {
    cost_item_id: itemId,
    ...removed,
  });

  revalidatePath(`/dashboard/events/${eventId}/costs`);
  return { ok: true };
}
