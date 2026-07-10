-- ─────────────────────────────────────────────────────────────────────────────
-- TEMPLATE — Meta CAPI / GA4-MP outbox delivery tracking (rivas_2.0 migration 046)
-- OPTIONAL. Only needed if you add server-side conversion tracking.
--
-- Demonstrates the key property of this architecture: a SECOND consumer rides the
-- SAME business_events outbox by adding its own gate columns. The conversion
-- dispatcher drains rows where meta_capi_sent_at is null, idempotently and with
-- retry independent of Senzai — zero changes to any emitter.
--
-- Additive + nullable → zero impact on existing inserts. The dispatcher that writes
-- these columns is hard-gated behind META_* env vars (no token = no send = no write),
-- so this migration is inert until conversion tracking is switched on.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.business_events
  add column if not exists meta_capi_sent_at timestamptz,
  add column if not exists meta_capi_error   text;

-- Drain index — same shape as business_events_unsent_idx.
create index if not exists business_events_meta_capi_unsent_idx
  on public.business_events (occurred_at)
  where meta_capi_sent_at is null;
