-- ─────────────────────────────────────────────────────────────────────────────
-- TEMPLATE — Event Schema (rivas_2.0 migration 006)
-- Entities: business_events, automation_events, communication_events
-- All append-only tables.
--
-- business_events is THE outbox the Senzai spine drains. The other two are audit
-- siblings that the Senzai KPI standard lists as primary metric sources — keep
-- them if you want hours-saved / response-time analytics, drop them if not.
--
-- The entity_type / source comments below are rivas-specific examples — adjust
-- the enums in comments to your domain (they are free-text columns, not CHECKs).
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── business_events ─────────────────────────────────────────────────────────
-- Canonical lifecycle events. Source of truth for Senzai ingestion.
-- NEVER update or delete the event facts. The ONLY mutated columns are the
-- delivery-tracking pair (senzai_sent_at / senzai_error).

create table public.business_events (
  id                    uuid primary key default gen_random_uuid(),

  -- Canonical event name (entity.action format per Senzai standard)
  event_name            text not null,

  -- When the business fact occurred (not when the row was written)
  occurred_at           timestamptz not null,

  -- Primary entity
  entity_type           text not null,  -- lead | booking | payment | referral | inksider | review
  entity_id             uuid not null,

  -- Source context
  source_route          text not null,           -- /api/webhooks/cal-com
  authoritative_source  text not null,           -- cal.com | stripe.checkout.session.completed

  -- Deduplication — format: entity_type:entity_id:event_name
  idempotency_key       text not null unique,

  -- References to related entities (lean JSONB — no raw vendor blobs)
  refs                  jsonb not null default '{}',

  -- Business context (normalized, not raw)
  data                  jsonb not null default '{}',

  -- Senzai delivery tracking
  senzai_sent_at        timestamptz,
  senzai_error          text,

  created_at            timestamptz not null default now()
);

create index business_events_event_name_idx on public.business_events (event_name);
create index business_events_entity_idx on public.business_events (entity_type, entity_id);
create index business_events_occurred_at_idx on public.business_events (occurred_at);
-- partial index that keeps the unsent queue cheap to scan every minute:
create index business_events_unsent_idx on public.business_events (created_at)
  where senzai_sent_at is null;


-- ─── automation_events (optional audit sibling) ──────────────────────────────
-- Tracks automation actions taken (n8n triggers, Supabase functions, crons).
-- Append-only for audit. Feeds "tasks_handled_automatically" / "hours_saved".

create table public.automation_events (
  id                    uuid primary key default gen_random_uuid(),
  event_type            text not null,           -- email_sent | kommo_synced | n8n_triggered | etc.
  related_entity_type   text not null,
  related_entity_id     uuid not null,
  automation_source     text not null,           -- n8n | supabase_function | dashboard | cron
  status                text not null
                          check (status in ('success', 'failed', 'skipped')),
  metadata              jsonb,
  occurred_at           timestamptz not null default now(),
  created_at            timestamptz not null default now()
);

create index automation_events_entity_idx on public.automation_events (related_entity_type, related_entity_id);
create index automation_events_occurred_at_idx on public.automation_events (occurred_at);


-- ─── communication_events (optional audit sibling) ───────────────────────────
-- Tracks outbound and inbound communications across all channels.
-- Append-only. Feeds "avg_first_response_time" / "leads_replied_fast".

create table public.communication_events (
  id                uuid primary key default gen_random_uuid(),
  lead_id           uuid references public.leads(id) on delete set null,
  customer_id       uuid references public.customers(id) on delete set null,

  channel           text not null
                      check (channel in ('email', 'whatsapp', 'sms', 'instagram', 'facebook')),
  direction         text not null
                      check (direction in ('inbound', 'outbound')),

  template_name     text,
  kommo_message_id  text,
  content_summary   text,

  sent_at           timestamptz not null,
  status            text not null default 'sent'
                      check (status in ('sent', 'delivered', 'failed', 'read')),

  created_at        timestamptz not null default now()
);

create index communication_events_lead_id_idx on public.communication_events (lead_id) where lead_id is not null;
create index communication_events_customer_id_idx on public.communication_events (customer_id) where customer_id is not null;
create index communication_events_channel_idx on public.communication_events (channel);
create index communication_events_sent_at_idx on public.communication_events (sent_at);
