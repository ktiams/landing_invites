// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE — PART C: the bridge from a Cal webhook handler INTO Senzai.
//
// ILLUSTRATIVE (not a drop-in route). Shows the one move every emitter makes:
// after the Supabase write succeeds, RECORD a business_events row. That's it —
// the senzai-retry drainer delivers it later.
//
// Vocabulary, so the two halves don't get confused:
//   • RECORD  (here, request path)  = INSERT into business_events. Cheap, local.
//   • EMIT/DELIVER (drainer)         = emitBusinessEvent() → emitToSenzai() POST.
// You RECORD synchronously in the handler; you never DELIVER inline (gotcha B4).
// ─────────────────────────────────────────────────────────────────────────────

import { createSupabaseService } from '@/lib/supabase/service'

type Supabase = ReturnType<typeof createSupabaseService>

/**
 * Append one event to the outbox. Idempotent: if the idempotency_key already
 * exists, this is a no-op (we either pre-check or swallow the unique violation).
 *
 * Reuse this verbatim for ANY integration — Stripe, Kommo, ATH, reviews. Only the
 * event_name / authoritative_source / refs / data differ.
 */
export async function recordBusinessEvent(
  supabase: Supabase,
  input: {
    eventName: string            // 'cal.booking_rescheduled'  (entity.action)
    occurredAt?: string          // the REAL fact time; defaults to now (gotcha B6)
    entityType: string           // 'booking'
    entityId: string             // internal Supabase UUID — never a vendor id
    sourceRoute: string          // '/api/webhooks/cal-com'
    authoritativeSource: string  // 'cal.com'
    idempotencyKey: string       // 'entity_type:entity_id:event_name' (+ discriminator)
    refs?: Record<string, unknown>
    data?: Record<string, unknown>  // put amount_cents + currency here for $ events
  }
): Promise<void> {
  // Pre-check guard (also protected by the UNIQUE index on idempotency_key).
  const { data: existing } = await supabase
    .from('business_events')
    .select('id')
    .eq('idempotency_key', input.idempotencyKey)
    .maybeSingle()
  if (existing) return

  const { error } = await supabase.from('business_events').insert({
    event_name: input.eventName,
    occurred_at: input.occurredAt ?? new Date().toISOString(),
    entity_type: input.entityType,
    entity_id: input.entityId,
    source_route: input.sourceRoute,
    authoritative_source: input.authoritativeSource,
    idempotency_key: input.idempotencyKey,
    refs: input.refs ?? {},
    data: input.data ?? {},
    senzai_sent_at: null,
    senzai_error: null,
  })

  // 23505 = unique_violation → a concurrent handler already recorded it. Fine.
  if (error && error.code !== '23505') {
    console.error('[business_events] insert failed', { key: input.idempotencyKey, error })
  }
}

// ── Worked example: the BOOKING_RESCHEDULED webhook handler ──────────────────
// Order of operations follows the REQUIRED WRITE ORDER: Supabase → (Kommo) → Senzai.
export async function handleBookingRescheduled(
  supabase: Supabase,
  args: { oldUid: string; newUid: string; newStart: string }
): Promise<void> {
  const { oldUid, newUid, newStart } = args

  // (A3) dual-uid lookup: customer reschedules carry the OLD uid; admin reschedules
  // already wrote the NEW uid before this webhook landed.
  let { data: booking } = await supabase
    .from('bookings')
    .select('id, lead_id')
    .eq('cal_booking_uid', oldUid)
    .maybeSingle()
  if (!booking) {
    ;({ data: booking } = await supabase
      .from('bookings')
      .select('id, lead_id')
      .eq('cal_booking_uid', newUid)
      .maybeSingle())
  }
  if (!booking) return // not one of our bookings (manual Cal booking by staff)

  // 1) Supabase truth FIRST — (A7) write the slot's start time, not new Date().
  await supabase
    .from('bookings')
    .update({ cal_booking_uid: newUid, scheduled_at: newStart })
    .eq('id', booking.id)

  // 2) (optional) advance Kommo stage here — retryable, never roll back truth.

  // 3) Emit to Senzai = RECORD one outbox row. The drainer delivers it.
  await recordBusinessEvent(supabase, {
    eventName: 'cal.booking_rescheduled',
    occurredAt: newStart,
    entityType: 'booking',
    entityId: booking.id,
    sourceRoute: '/api/webhooks/cal-com',
    authoritativeSource: 'cal.com',
    idempotencyKey: `cal.booking_rescheduled:${newUid}:${newStart}`,
    refs: { booking_id: booking.id, lead_id: booking.lead_id, cal_booking_uid: newUid },
    data: { old_uid: oldUid, new_scheduled_at: newStart },
  })

  // NOTE: the webhook route wrapping this MUST still return HTTP 200 even if the
  // above threw (gotcha: Cal retries non-2xx into state corruption). Catch + log.
}
