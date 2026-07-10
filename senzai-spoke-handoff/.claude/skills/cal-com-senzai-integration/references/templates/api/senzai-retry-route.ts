// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE — app/api/cron/senzai-retry/route.ts
//
// The drainer. Pulls unsent business_events rows and delivers them to Senzai via
// emitBusinessEvent. Triggered every 1 minute by the senzai-drainer n8n workflow
// (Vercel Hobby can't do sub-24h crons). Idempotent + safe to over-run.
//
// ⚠️ GOTCHA B1: the SELECT below filters on `senzai_sent_at IS NULL` ONLY — it does
// NOT exclude rows with a senzai_error. So a row that fails delivery is retried
// every tick FOREVER (no backoff, no max-attempts, no dead-letter). If you need a
// poison-pill cutoff, add an `attempts`/`senzai_attempts` column and extend the
// filter to `.or('senzai_error.is.null,senzai_attempts.lt.N')`.
//
// ⚠️ GOTCHA B2: the claim is NOT atomic (SELECT-then-fire). Two overlapping ticks
// can grab the same row. This is safe ONLY because Senzai dedupes on
// idempotency_key server-side — never rely on the outbox alone for exactly-once.
//
// The dispatchPendingConversions() line is OPTIONAL — delete it (and the import)
// if you're not doing Meta CAPI / GA4 conversion tracking.
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseService } from '@/lib/supabase/service'
import { emitBusinessEvent } from '@/lib/senzai/emit'
import { dispatchPendingConversions } from '@/lib/tracking/conversions' // optional
import { safeEquals, bearer } from '@/lib/security/secret-compare'

const BATCH_SIZE = 50

export async function GET(request: NextRequest) {
  // Accept BOTH our legacy x-cron-secret header AND the
  // `Authorization: Bearer <CRON_SECRET>` header Vercel Cron sends, so the schedule
  // declared in vercel.json (or the n8n trigger) actually authenticates.
  const cronSecret = process.env.CRON_SECRET
  const cronOk =
    safeEquals(request.headers.get('x-cron-secret'), cronSecret) ||
    safeEquals(bearer(request.headers.get('authorization')), cronSecret)
  if (!cronOk) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createSupabaseService()

  // Conversion tracking rides this same cron — separate gate column
  // (meta_capi_sent_at) so it drains independently of Senzai. No-ops until Meta/GA4
  // env is configured (ships dark). OPTIONAL — remove if not using conversions.
  const conversions = await dispatchPendingConversions(supabase, BATCH_SIZE)

  // Events not yet delivered to Senzai (includes ones that errored on a prior tick).
  const { data: unsent } = await supabase
    .from('business_events')
    .select('id')
    .is('senzai_sent_at', null)
    .order('occurred_at', { ascending: true })
    .limit(BATCH_SIZE)

  if (!unsent || unsent.length === 0) {
    return NextResponse.json({ processed: 0, conversions })
  }

  const results = await Promise.allSettled(
    unsent.map((row) => emitBusinessEvent(supabase, row.id))
  )

  const succeeded = results.filter((r) => r.status === 'fulfilled').length
  const failed = results.filter((r) => r.status === 'rejected').length

  return NextResponse.json({ processed: unsent.length, succeeded, failed, conversions })
}
