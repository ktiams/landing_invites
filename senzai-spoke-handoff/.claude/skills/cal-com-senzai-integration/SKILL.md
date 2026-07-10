---
name: cal-com-senzai-integration
description: >-
  Connect Cal.com as a native booking backend AND emit every booking lifecycle
  event into Senzai — the multi-tenant intelligence platform that is the common
  denominator across all our client apps (Rivas 2.0 is the flagship). Covers the
  Cal v2 API client, webhook-driven sync, the rescue-token reschedule flow, and —
  critically — the Supabase `business_events` outbox + `/api/cron/senzai-retry`
  drainer that delivers normalized events to Senzai's ingest endpoint. Use this
  skill whenever the work involves Cal.com, calendar booking, slot pickers, booking
  webhooks, self-reschedule links, OR emitting business events to Senzai, wiring the
  business_events outbox, the senzai-retry cron, the senzai-drainer n8n workflow, or
  any new integration that must report into Senzai. Built from rivas_2.0 production;
  the Senzai emission half ports to ANY integration (Stripe, Kommo, ATH, reviews),
  not just Cal.com.
---

# Cal.com ↔ Senzai integration

This skill captures two things that always travel together in our stack:

1. **How to wire Cal.com** into a Next.js + Supabase app as a *backend booking
   service* (no iframe, custom UI, server-side booking creation, webhook sync).
2. **How that integration talks to Senzai** — the intelligence layer above every
   client app we build. The Senzai half is the reusable spine; Cal.com is just the
   worked example. Stripe, Kommo, ATH Móvil, reviews, and loyalty all talk to Senzai
   the *exact same way*.

**Division of labor with sibling skills.** This skill owns the **Senzai spine** and
the **bridge** that connects a calendar integration to it — that's the net-new code
in `references/templates/`. The exhaustive Cal.com mechanics (the full v2 client,
team-dispatch, all 4 reschedule + 4 cancel paths, 25 templates) live in the
**`cal-com-native-integration`** skill — this skill points there rather than
duplicating, to avoid drift. Read Part A here for the Cal *philosophy + gotchas*;
go to the sibling skill for the Cal *code*.

## When to use this skill

Trigger this skill when the work involves:

- Integrating Cal.com into a new Senzai client app (or migrating off the Cal embed).
- Building a slot picker → pay → server-side booking flow.
- Debugging Cal webhook signatures, reschedule sync, or date-format problems.
- **Emitting any business event into Senzai** — writing to `business_events`, wiring
  `/api/cron/senzai-retry`, the `senzai-drainer` n8n workflow, or the `emitToSenzai`
  envelope.
- Adding a *brand-new* integration (not Cal) that must report into Senzai — the
  Part B contract here is the template for all of them.
- Standing up a new client app and asking "how does this thing talk to Senzai?"

If you only need a `<cal-inline>` embed with no backend sync and no Senzai
reporting, you don't need this skill.

## The one law that governs everything: REQUIRED WRITE ORDER

Internalize the system hierarchy before any code. It is non-negotiable and identical
in every app we ship:

```txt
SENZAI      = Intelligence / multi-tenant parent platform   (consumes events)
APP (Rivas) = Client business operating system              (UX / workflow)
SUPABASE    = Real source of truth                          (Postgres — owns truth)
KOMMO       = CRM / communication layer                     (mirrors truth)
```

**Supabase is the only source of truth.** Cal.com, Stripe, Kommo, n8n, *and Senzai*
are all downstream. Whenever something important happens, the order is **always**:

1. **Write to Supabase first** and confirm the transaction succeeded.
2. **Sync Kommo** if the lifecycle stage changed (retryable; never roll back truth
   if Kommo fails).
3. **Emit the event to Senzai** — and "emit" means *insert a row into the
   `business_events` outbox*, NOT call Senzai inline.
4. **Log the outcome.**

> **Senzai is observational, never control flow.** A Senzai outage, a Meta CAPI
> outage, or an unconfigured Senzai endpoint must NEVER block a booking, a payment,
> or a reschedule. The outbox (Part B) enforces this structurally: the request path
> only does a cheap local `INSERT`; a separate cron delivers to Senzai later.

---

# PART A — Connecting Cal.com

## Core philosophy

**Your platform owns the UI; Cal owns the calendar truth.** The customer never sees
Cal branding. Cal is the availability source of truth, the conflict detector, the
video-link provisioner, and (optionally) the reminder sender. Cal does **not** own
payments, your UI, your CRM sync, or business rules like "who is eligible to book."

**Bookings are created server-side, AFTER the business logic runs.** The Cal booking
is the *last* step, not the first:

1. Customer picks a slot in your UI — held client-side / in your DB, **not** in Cal yet.
2. Customer completes forms + payment.
3. **Server-side**, you call `createCalBooking()` with the held slot.
4. Cal returns the booking UID → persist on `bookings.cal_booking_uid`.
5. Webhooks keep your DB in sync if the customer later edits via Cal's emails.

This kills "ghost reservations." The trade-off is a race: if the slot is taken in the
seconds between selection and payment, booking creation fails — which is exactly what
the **rescue-token flow** handles.

## The `lib/calcom/` layout (rivas_2.0)

```
lib/calcom/
├── client.ts        ← Cal v2 REST wrapper: createCalBooking / getCalBooking /
│                       cancelCalBooking / getCalAvailableSlots / rescheduleCalBooking
├── event-types.ts   ← Event-type ID constants + resolveEventTypeId() dispatcher
└── reschedule.ts    ← Rescue-token flow: verifyOrTokenizeBooking /
                        finalizeBookingAfterPayment / findBookingByRescheduleToken /
                        completeReschedule
```

Full code templates: **`cal-com-native-integration` skill →
`references/templates/lib-cal/`**. (Single-host adds nothing else; team-dispatch adds
`dispatch.ts`.)

## Auth & API versions (exact)

- Base URL: `https://api.cal.com/v2`
- Auth: `Authorization: Bearer ${CAL_COM_API_KEY}`
- **Version header mandatory on every call:** `cal-api-version`.
  - Bookings / cancel / reschedule → `2026-02-25`
  - Slots → `2024-09-04` (the slots endpoint stabilized on an older schema)
- Attendee timezone hardcoded to `America/Puerto_Rico` (AST, UTC-4). **Change this per
  client** — the single most copy-pasted mistake when porting.
- For variable-length sessions, pass `lengthInMinutes` via
  `createCalBooking({ durationMinutes })` to override the event-type default.

## Webhook handler

Route: `app/api/webhooks/cal-com/route.ts` (`POST`).

- **Signature:** HMAC-SHA256 over the *raw* body, header `x-cal-signature-256`, secret
  `CAL_COM_WEBHOOK_SECRET`, compared with `timingSafeEqual`. The `sha256=` prefix is
  **optional** — strip it if present.
- **Events handled:** `BOOKING_CREATED`, `BOOKING_RESCHEDULED`, `BOOKING_CANCELLED`,
  `MEETING_ENDED`.
- **Always return 200**, even on handler error. Cal retries non-2xx, and a
  partial-failure retry corrupts state worse than acking. Rely on `business_events`
  for failure visibility instead.
- Each handler does its Supabase write **and then inserts a `business_events` row** —
  this is the Part C bridge.

## Rescue-token reschedule flow

When a slot is lost after payment (or a booking needs the customer to re-pick),
`reschedule.ts` mints a token instead of failing:

- Token = 32-byte hex (`randomBytes(32).toString('hex')`), TTL **7 days**.
- Columns: `reschedule_token`, `reschedule_token_expires_at`,
  `reschedule_required_reason`, `reschedule_completed_at`.
- The token **is** the auth for the public endpoints
  `/api/reschedule/[token]/availability` and `/api/reschedule/[token]/confirm`.
- On confirm, a *new* Cal booking is created, the token is consumed
  (`completeReschedule`), and a `booking.self_rescheduled` event is emitted.

## Single-host vs team-dispatch

Rivas is **single-host**: one Cal account, three event types (in-person consult,
remote consult, tattoo session), no assignment logic. For multi-staff clients, add a
`dispatch.ts` layer that selects the host *before* `createCalBooking()` (see the
sibling skill's `references/team-dispatch.md`). **Everything in Part B is identical
regardless of mode.**

## Cal.com DO / DON'T

| ✅ DO | ❌ DON'T |
|------|---------|
| Create the booking server-side after payment commits | Reserve the Cal slot before the customer pays (ghost reservations) |
| Persist `cal_booking_uid` + `scheduled_at` in the first migration | Add `cal_booking_uid` later as an afterthought (caused a prod outage) |
| Send the version header on every request | Assume v2 defaults to a version |
| Return 200 from the webhook always | Return 4xx/5xx and let Cal retry into corruption |
| Look up reschedules by BOTH old and new uid | Trust the webhook carries the uid your DB has |
| Use `resolveEventTypeId()` everywhere | Hardcode event-type IDs in individual routes |
| Mint a rescue token when a slot is gone | Hard-fail the customer with a 500 |
| Treat `location` (a URL) as the meeting link for remote events | Expect a separate `meetingUrl` field to always be present |

---

# PART B — Talking to Senzai (the common denominator)

This half is identical in every app we build. Cal events flow through it, but so do
Stripe payments, Kommo stage changes, reviews, and loyalty. **Learn this once; reuse
it forever.** Templates: `references/templates/` (all the code below is bundled).

## What Senzai is — and what it is NOT

Senzai is the **multi-tenant intelligence parent platform**: cross-client reporting,
KPI dashboards, ROI analytics, portfolio benchmarking. It *consumes normalized events*
produced by each client app.

- Senzai is **NOT** a source of truth — Supabase is.
- Senzai is **NOT** in the request path — it is fed asynchronously via an outbox.
- Senzai is **NOT** n8n. n8n is a *dumb email/notification sender*; Senzai is the
  *analytics ingest*. (The one overlap: the `senzai-drainer` n8n workflow is just a
  cron *trigger* that pings the drainer endpoint — it carries no business logic.)

## The contract has three pieces

```
[1] business_events outbox  →  [2] senzai-retry drainer  →  [3] emitToSenzai envelope
   (you INSERT here)            (cron pulls unsent rows)     (POST to Senzai ingest)
```

### Piece 1 — The `business_events` outbox table

Template: `references/templates/sql/business_events.sql`. The canonical lifecycle log
and the *only* thing the request path writes:

```sql
create table public.business_events (
  id                    uuid primary key default gen_random_uuid(),
  event_name            text not null,        -- entity.action  (e.g. 'cal.booking_created')
  occurred_at           timestamptz not null, -- when the FACT happened, not when inserted
  entity_type           text not null,        -- lead | booking | payment | referral | inksider | review
  entity_id             uuid not null,
  source_route          text not null,        -- '/api/webhooks/cal-com'
  authoritative_source  text not null,        -- 'cal.com' | 'stripe.checkout.session.completed' | ...
  idempotency_key       text not null unique, -- 'entity_type:entity_id:event_name'
  refs                  jsonb not null default '{}',  -- related entity ids (lean — no vendor blobs)
  data                  jsonb not null default '{}',  -- normalized business context
  senzai_sent_at        timestamptz,          -- delivery tracking (NULL = not yet delivered)
  senzai_error          text,                 -- last delivery error
  created_at            timestamptz not null default now()
);
create index business_events_unsent_idx on public.business_events (created_at)
  where senzai_sent_at is null;
```

Append-only for the *facts*. The only mutated columns are the delivery-tracking pair
(`senzai_sent_at`, `senzai_error`). Never `UPDATE`/`DELETE` the event itself.

> A second consumer (Meta CAPI + GA4 conversions) rides this *same* table via a
> parallel gate column `meta_capi_sent_at`
> (`references/templates/sql/business_events_meta_capi.sql`). Proof the outbox
> generalizes: a new consumer = one column + a sibling dispatcher, zero emitter
> changes.

### Piece 2 — The drainer cron

Template: `references/templates/api/senzai-retry-route.ts`.

- `GET`, authed by **either** `x-cron-secret` header **or**
  `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron sends the latter).
- Selects up to `BATCH_SIZE = 50` rows where `senzai_sent_at IS NULL`, oldest
  `occurred_at` first.
- Fires through `emitBusinessEvent` with `Promise.allSettled` (one bad event never
  blocks the batch).
- Also calls `dispatchPendingConversions()` (the Meta/GA4 sibling) each tick — drop
  that line if you're not doing conversions.
- Triggered every **1 minute** by the `senzai-drainer` n8n workflow
  (`references/templates/n8n/senzai-drainer.workflow.json`), which POSTs the endpoint
  with the bearer token and alerts if `failed > 0`. (Vercel Hobby can't do sub-24h
  crons — use n8n.)

### Piece 3 — The emit envelope

Template: `references/templates/lib-senzai/emit.ts`. `emitBusinessEvent` reads the
row, maps it to the canonical `SenzaiEnvelope`, and POSTs it:

```ts
// POST ${SENZAI_INGEST_URL}
// headers: x-senzai-connection-key, x-senzai-connection-secret
{
  event_name,                       // row.event_name
  contract_version: '2026-04-21',   // bump deliberately; Senzai keys off this
  source_event_id: row.id,
  idempotency_key: row.idempotency_key,   // Senzai dedupes server-side on this
  occurred_at: row.occurred_at,
  entity: { type: row.entity_type, id: row.entity_id },
  amount: /* only if data.amount_cents is finite */ {
    value: Math.round(data.amount_cents),
    currency: data.currency ?? 'USD',
    unit: 'cents',
  },
  attributes: { refs, data, source_route, authoritative_source },
}
```

On success → set `senzai_sent_at = now()`, clear `senzai_error`. On failure → record
`senzai_error` and rethrow (the cron counts it failed; it stays unsent).

## The Cal → Senzai event catalog

The actual `event_name` strings the Cal integration emits. Note the **`cal.*`
namespace** for webhook-originated events, distinct from the internal `booking.*`
namespace for our own flow:

| event_name | Emitted from | Trigger |
|---|---|---|
| `cal.booking_created` | cal-com webhook | `BOOKING_CREATED` backstop |
| `cal.booking_rescheduled` | cal-com webhook | customer moved the slot in Cal |
| `cal.booking_cancelled` | cal-com webhook | customer cancelled in Cal |
| `cal.meeting_ended` | cal-com webhook | `MEETING_ENDED` (auto-completes consults only) |
| `booking.self_rescheduled` | rescue-token confirm route | customer used our rescue link |

When you add events, follow `entity.action` and namespace by origin when an external
system is the author.

## Senzai DO / DON'T

| ✅ DO | ❌ DON'T |
|------|---------|
| `INSERT` into `business_events` in the request path | `await fetch(SENZAI_INGEST_URL)` inline in a route/webhook |
| Let the cron deliver asynchronously | Block a booking on a Senzai response |
| Set `idempotency_key = entity_type:entity_id:event_name` | Omit it and let retries double-count |
| Put `occurred_at` = the real fact time | Use `now()` for an event that happened earlier |
| Keep `refs`/`data` lean + normalized | Dump raw Cal/Stripe vendor blobs into `data` |
| Bump `contract_version` deliberately when the shape changes | Silently change the envelope shape |
| Leave Senzai env unset in dev (ships dark) | Assume unset = events queue for later (they don't — gotcha B3) |

---

# PART C — Wiring a Cal event INTO Senzai (the bridge)

Template: `references/templates/api/webhook-emit-bridge.ts`. The connective tissue is
a few lines at the end of each Supabase write. Inside a Cal webhook handler, *after*
updating the booking row:

```ts
// 1) Supabase truth is already written above (booking status/scheduled_at updated).
// 2) (optional) Kommo stage advanced here, retryable.
// 3) Emit to Senzai = INSERT one outbox row. The drainer does the rest.
const idempotencyKey = `cal.booking_rescheduled:${newUid}:${newStart}`

// idempotency guard: skip if we've already logged this exact fact
const { data: existing } = await supabase
  .from('business_events').select('id').eq('idempotency_key', idempotencyKey).maybeSingle()
if (existing) return

await supabase.from('business_events').insert({
  event_name: 'cal.booking_rescheduled',
  occurred_at: new Date().toISOString(),     // or the Cal payload's event time
  entity_type: 'booking',
  entity_id: booking.id,
  source_route: '/api/webhooks/cal-com',
  authoritative_source: 'cal.com',
  idempotency_key: idempotencyKey,
  refs: { booking_id: booking.id, lead_id: booking.lead_id, cal_booking_uid: newUid },
  data: { old_uid: oldUid, new_scheduled_at: newStart },
  senzai_sent_at: null,
  senzai_error: null,
})
```

That's the entire contract. Any new integration (Stripe, ATH, reviews, loyalty) emits
to Senzai by doing exactly this — only `event_name`, `authoritative_source`, `refs`,
and `data` change. The same row, when it carries `data.amount_cents`, also becomes the
Meta CAPI/GA4 conversion automatically.

## Identity model

Every entity that crosses systems carries stable foreign handles:

```
internal_uuid · supabase_id · kommo_id · stripe_id · calcom_id · senzai_external_id
```

For bookings, the `calcom_id` pair is `cal_booking_uid` + `cal_event_id`. Joins always
key off the **internal Supabase UUID**, never a third-party id.

## Environment variables

**Cal.com:** `CAL_COM_API_KEY`, `CAL_COM_WEBHOOK_SECRET`,
`CAL_COM_CONSULTATION_EVENT_TYPE_ID`, `CAL_COM_CONSULTATION_REMOTE_EVENT_TYPE_ID`,
`CAL_COM_TATTOO_SESSION_EVENT_TYPE_ID`, plus `NEXT_PUBLIC_CAL_COM_*` for client URLs.

**Senzai + drainer:** `SENZAI_INGEST_URL`, `SENZAI_CONNECTION_KEY`,
`SENZAI_CONNECTION_SECRET`, `CRON_SECRET`. If the three `SENZAI_*` vars are unset,
emission is skipped silently — see gotcha B3 for the important caveat.

## Setup workflow (end to end)

1. **Provision Cal** — API key, create event types, subscribe the webhook with a
   strong secret. Note the numeric event-type IDs.
2. **Set env** — both groups above.
3. **Migrations** — add `cal_booking_uid`, `cal_event_id`, `scheduled_at`,
   `meeting_url`, `duration_minutes` to `bookings` **in the first migration**; add
   rescue-token columns; create the `business_events` outbox; add `meta_capi_*`
   columns if doing conversions.
4. **Drop in `lib/calcom/`** (sibling skill) — adjust event-type IDs + timezone.
5. **Drop in `lib/senzai/emit.ts`** (`references/templates/lib-senzai/emit.ts`) —
   unchanged across projects.
6. **Slot picker** → fetches `/api/public/cal-availability`, holds selection client-side.
7. **Booking-confirm route** → `createCalBooking()` server-side after payment, then
   **INSERT a `business_events` row**.
8. **Webhook handler** → `/api/webhooks/cal-com` with signature verify + the four
   handlers, each ending in a `business_events` insert (Part C).
9. **Rescue flow** → `/api/reschedule/[token]/{availability,confirm}`.
10. **Drainer** → `/api/cron/senzai-retry` + the `senzai-drainer` n8n workflow on a
    1-minute schedule.

---

## Known gotchas — read before debugging

All hit in production. The fixes are intentional; this explains *why* so you don't
undo them.

### Cal gotchas

**A1 — `cal_booking_uid` missing from the schema.** An early outage traced to the
column not existing when the webhook tried to look up a booking. Add all Cal columns
in the *first* bookings migration.

**A2 — webhook signature.** Verify HMAC-SHA256 over the **raw** body, accept the
optional `sha256=` prefix, use `timingSafeEqual`. A naïve string compare, or parsing
the body before verifying, both fail.

**A3 — `BOOKING_RESCHEDULED` uid ambiguity.** Customer-initiated reschedules arrive
with the OLD uid still in your DB; admin-initiated ones already wrote the NEW uid
before the webhook lands. Look up by both.

**A4 — Cal uses `Z`, Kommo uses `+00:00`.** The *same* `scheduled_at` string must be
ISO-with-`Z` for Cal and ISO-with-`+00:00` offset for Kommo's `date_time` custom
fields. Mixing them yields silent `InvalidDateFormat` from Kommo. (See the
`kommo-integration` skill gotcha #1.)

**A5 — `MEETING_ENDED` must not auto-complete long bookings.** Auto-completing a
consultation is fine; auto-completing a tattoo session (which needs balance payment +
waiver validation) is not. Gate by booking type.

**A6 — hardcoded event-type IDs.** The dashboard reschedule route hardcodes IDs
instead of using `resolveEventTypeId()`, so it can't handle remote consults. Always
route through `event-types.ts`.

**A7 — `scheduled_at` ≠ booked-at.** Write the slot's start time from Cal's response,
not `new Date()` (which is when the row was created).

### Senzai gotchas

**B1 — errored events retry forever, with no backoff.** The drainer selects on
`senzai_sent_at IS NULL` *only* — it does **not** exclude rows with a `senzai_error`.
So a row that fails delivery is re-tried every single minute, indefinitely, with no
exponential backoff, no max-attempts, and no dead-letter. A permanently-malformed
event becomes a hot row forever. If you need a poison-pill cutoff, add an attempts
column + a `senzai_error IS NULL OR attempts < N` filter (the `scheduled_jobs` queue
shows the backoff pattern: `attempts² · 60s`).

**B2 — the claim is not atomic.** The drainer does `SELECT ids` then fires; two
overlapping cron ticks can both grab the same row. This is *safe* only because Senzai
dedupes on `idempotency_key` server-side. Never rely on the outbox alone for
exactly-once — the idempotency key is what makes it safe.

**B3 — unconfigured Senzai marks events SENT, not pending.** If `SENZAI_*` env is
unset, `emitToSenzai` returns without throwing, so `emitBusinessEvent` proceeds to set
`senzai_sent_at = now()`. The row is marked delivered even though nothing was sent.
Consequence: **events that drain during a "dark" period cannot be backfilled later** —
turning Senzai on does not replay them (they're already `sent`). If you need replay,
keep Senzai env set (pointing at a staging ingest) from day one, or add a "dark mode"
flag that leaves rows `pending` instead of marking them sent.

**B4 — don't emit inline.** It's tempting to `await fetch(SENZAI_INGEST_URL)` right in
the webhook. Don't. A slow/blocked Senzai then slows or fails the webhook, Cal retries,
and you get duplicate processing. The outbox exists precisely to decouple this.

**B5 — fire-and-forget dies on serverless.** A `void fetch(...)` after the response
returns is killed by Vercel when the function freezes. Anything that must happen after
you respond goes through the outbox/cron, never a dangling promise.

**B6 — `occurred_at` vs `created_at`.** Senzai's analytics key off `occurred_at` (the
real fact time). For backfilled or delayed events, set it explicitly; don't let it
default to insert time or your funnel timing is wrong.

---

## What WORKED (keep doing)

- **Outbox over inline calls.** Decoupling Senzai/Meta delivery from the request path
  meant a Senzai or Meta outage never once broke a booking. Highest-leverage decision.
- **One emit helper + one drainer.** All delivery logic in `lib/senzai/emit.ts` and one
  cron — a single place to reason about retries, auth, and the envelope.
- **Idempotency keys everywhere** (`entity:id:event`). Webhook retries, replays, and
  overlapping cron ticks all became safe instead of duplicating.
- **Server-side booking after payment (Fase F).** Eliminated ghost reservations; the
  rescue-token flow turned the race condition into a clean UX instead of a 500.
- **Ride-along consumers.** Conversion tracking (Meta CAPI/GA4) reused the same outbox
  with one extra gate column — proof the pattern generalizes to any consumer.
- **Ships-dark gating.** Env-absent = no-op let the whole pipeline merge to prod before
  the Senzai/Meta endpoints were live.

## What did NOT work (avoid)

- **Adding Cal columns late** → a prod outage (A1). Schema-first.
- **Fire-and-forget side effects** → silently dropped on Vercel (B5).
- **Hardcoded event-type IDs** drifting from `event-types.ts` (A6).
- **Assuming failed Senzai rows back off** — they hammer every minute (B1).
- **Assuming dark-period events backfill** — they're marked sent and lost (B3).
- **No idempotency on `BOOKING_CREATED`** — that handler can still double-insert; it
  should use the same key guard as the reschedule handler.

---

## Templates in this skill

```
references/templates/
├── lib-senzai/emit.ts                      ← the spine (emitToSenzai + emitBusinessEvent), ports unchanged
├── sql/business_events.sql                 ← the outbox + audit sibling tables (migration 006)
├── sql/business_events_meta_capi.sql       ← ride-along consumer columns (migration 046, optional)
├── api/senzai-retry-route.ts               ← the drainer cron
├── api/webhook-emit-bridge.ts              ← Part C: how a webhook handler emits to Senzai
└── n8n/senzai-drainer.workflow.json        ← 1-minute cron trigger (scrub CRON_SECRET before importing)
```

For the **Cal.com** code (client, event-types, reschedule, webhook route, slot picker,
rescue routes, migrations) → use the **`cal-com-native-integration`** skill's
`references/templates/`. This skill deliberately does not duplicate them.

## Quick reference

- **Cal mechanics, exhaustive** → `cal-com-native-integration` skill.
- **Senzai spine code** → `references/templates/lib-senzai/emit.ts` + `api/senzai-retry-route.ts`.
- **The bridge** → `references/templates/api/webhook-emit-bridge.ts`.
- **Outbox schema** → `references/templates/sql/business_events.sql`.
- **In-repo blueprint (rivas_2.0)** → `docs/skills/cal-com-senzai-skill.md`.
- **Senzai hierarchy + write order (rivas_2.0)** → `docs/RIVAS_2_0_SENZAI_KOMMO_MASTER_CONTEXT.md`.
- **KPI language the events feed (rivas_2.0)** → `SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md`.

## What this skill does NOT cover

- **Cal Atoms / Cal self-hosted / Cal managed-user (multi-tenant OAuth)** — same
  boundaries as the parent `cal-com-native-integration` skill.
- **The Senzai ingest server itself** — this skill is the *client* contract. The ingest
  endpoint schema is owned by the `senzai-v1` repo
  (`docs/integrations/external-platform-ingestion-playbook.md`, referenced in
  `lib/senzai/emit.ts`).
- **Kommo sync mechanics** — see the `kommo-integration` skill. This skill only notes
  *where* Kommo sits in the write order (step 2, before Senzai).
- **Payment processors** — Stripe/PayPal/ATH are independent; they emit to Senzai via
  the identical Part B contract, but their own integration is out of scope here.

If you hit an out-of-scope case, design from first principles — don't bend this skill.
