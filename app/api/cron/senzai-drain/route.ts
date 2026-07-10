import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { verifyCron } from "@/lib/http";
import { sendToSenzai } from "@/lib/senzai/emit";
import type { BusinessEventRow } from "@/lib/senzai/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const env = getServerEnv();
  if (!verifyCron(request, env.CRON_SECRET)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("business_events")
    .select("id,event_name,occurred_at,entity_type,entity_id,idempotency_key,refs,data,source_route,authoritative_source,senzai_attempts")
    .is("senzai_sent_at", null)
    .lt("senzai_attempts", 12)
    .lte("senzai_next_attempt_at", new Date().toISOString())
    .order("occurred_at")
    .limit(50);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = await Promise.allSettled((data as BusinessEventRow[]).map(async (row) => {
    try {
      const result = await sendToSenzai(row);
      if (!result.configured) return { id: row.id, status: "pending_unconfigured" };
      await supabase.from("business_events").update({ senzai_sent_at: new Date().toISOString(), senzai_error: null }).eq("id", row.id);
      return { id: row.id, status: "sent" };
    } catch (error) {
      const attempts = row.senzai_attempts + 1;
      const delaySeconds = Math.min(attempts ** 2 * 60, 21_600);
      await supabase.from("business_events").update({
        senzai_attempts: attempts,
        senzai_next_attempt_at: new Date(Date.now() + delaySeconds * 1000).toISOString(),
        senzai_error: error instanceof Error ? error.message.slice(0, 500) : "unknown_error",
      }).eq("id", row.id);
      throw error;
    }
  }));

  const sent = results.filter((item) => item.status === "fulfilled" && item.value.status === "sent").length;
  const pending = results.filter((item) => item.status === "fulfilled" && item.value.status === "pending_unconfigured").length;
  const failed = results.filter((item) => item.status === "rejected").length;
  return NextResponse.json({ selected: results.length, sent, pending, failed });
}
