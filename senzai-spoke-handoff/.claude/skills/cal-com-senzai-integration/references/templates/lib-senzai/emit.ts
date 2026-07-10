// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE — lib/senzai/emit.ts
//
// The Senzai emission "spine". Ports UNCHANGED across every Senzai client app.
// Two exports:
//   • emitToSenzai(envelope)            — POSTs one normalized envelope to Senzai
//   • emitBusinessEvent(supabase, id)   — reads a business_events row, maps it to
//                                         the envelope, delivers, and records
//                                         senzai_sent_at / senzai_error
//
// You almost never call emitToSenzai directly — the drainer cron calls
// emitBusinessEvent for each unsent row. Emitters in the request path only ever
// INSERT into business_events (see api/webhook-emit-bridge.ts).
//
// Adjust ONLY the import path for your Supabase service client.
// ─────────────────────────────────────────────────────────────────────────────

// Senzai ingestion contract — see docs/integrations/external-platform-ingestion-playbook.md
// in the senzai-v1 repo for the canonical envelope schema.

interface SenzaiEnvelope {
  event_name: string
  contract_version?: string
  source_event_id?: string
  idempotency_key?: string
  occurred_at: string
  entity?: { type?: string | null; id?: string | null }
  amount?: { value: number; currency: string; unit: 'cents' | 'major' }
  attributes?: Record<string, unknown>
}

export async function emitToSenzai(event: SenzaiEnvelope): Promise<void> {
  const url = process.env.SENZAI_INGEST_URL
  const key = process.env.SENZAI_CONNECTION_KEY
  const secret = process.env.SENZAI_CONNECTION_SECRET

  if (!url || !key || !secret) return // Senzai not configured — skip silently
  // ⚠️ GOTCHA B3: when unconfigured this returns WITHOUT throwing, so the caller
  // below marks the row senzai_sent_at = now() even though nothing was delivered.
  // Dark-period events therefore CANNOT be backfilled later. If you need replay,
  // point SENZAI_INGEST_URL at a staging ingest from day one, or add a dark-mode
  // flag here that leaves the row pending instead of letting the caller mark it sent.

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-senzai-connection-key': key,
      'x-senzai-connection-secret': secret,
    },
    body: JSON.stringify(event),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Senzai emit failed: ${res.status} ${body.slice(0, 200)}`)
  }
}

export async function emitBusinessEvent(
  supabase: ReturnType<typeof import('@/lib/supabase/service').createSupabaseService>,
  businessEventId: string
): Promise<void> {
  const { data: event } = await supabase
    .from('business_events')
    .select('*')
    .eq('id', businessEventId)
    .single()

  if (!event) return

  const data = (event.data ?? {}) as Record<string, unknown>
  const refs = (event.refs ?? {}) as Record<string, unknown>

  const amountCentsRaw = data.amount_cents
  const amount =
    typeof amountCentsRaw === 'number' && Number.isFinite(amountCentsRaw)
      ? {
          value: Math.round(amountCentsRaw),
          currency: typeof data.currency === 'string' ? data.currency : 'USD',
          unit: 'cents' as const,
        }
      : undefined

  try {
    await emitToSenzai({
      event_name: event.event_name,
      contract_version: '2026-04-21',
      source_event_id: event.id,
      idempotency_key: event.idempotency_key,
      occurred_at: event.occurred_at,
      entity: {
        type: event.entity_type,
        id: event.entity_id,
      },
      amount,
      attributes: {
        refs,
        data,
        source_route: event.source_route ?? null,
        authoritative_source: event.authoritative_source ?? null,
      },
    })

    await supabase
      .from('business_events')
      .update({ senzai_sent_at: new Date().toISOString(), senzai_error: null })
      .eq('id', businessEventId)
  } catch (err) {
    await supabase
      .from('business_events')
      .update({ senzai_error: err instanceof Error ? err.message : String(err) })
      .eq('id', businessEventId)
    throw err
  }
}
