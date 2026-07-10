# Meta Conversions API — implementation pattern

The server-side path is the real conversion channel. This file is the
code-level contract, abstracted from a working implementation. Keep it
provider/framework-neutral: the *contract* is reusable; the emitter changes
per architecture (see `trigger-architectures.md`).

## Module boundary

Put CAPI in a server-only module (e.g. `lib/meta-capi.ts` with
`import 'server-only'`). Nothing here may run in the browser — it holds the
access token.

## Configuration (all from environment)

- `META_PIXEL_ID` — same id the browser pixel uses
- `META_ACCESS_TOKEN` — secret, server-only
- `META_API_VERSION` — pin it (e.g. `v21.0`); don't float
- `META_TEST_EVENT_CODE` — optional; when set, routes to Events Manager
  Test Events. MUST be unset/removed in production.

## PII hashing (required)

Hash before sending. Normalize first, then SHA-256 (hex, lowercase):

- `em` (email): trim, lowercase → sha256
- `ph` (phone): strip non-digits, include country code → sha256
- `fn`, `ln` (first/last name): trim, lowercase → sha256
- `external_id`: stable user/lead id → sha256

Send **in clear** (Meta requires raw): `client_ip_address`,
`client_user_agent`, `fbc`, `fbp`. Never hash these four.

Only set a key if its value exists — do not send empty hashed strings.

## The `_fbc` / `_fbp` bridge (the non-obvious part)

The backend that fires `Purchase` (a payment webhook, an automation step) is
a server-to-server call with **no browser cookies**. Losing `_fbc`/`_fbp`
tanks match quality. Solution:

1. At the cookie-bearing request (checkout creation, lead submit), read
   `_fbc`/`_fbp` (accept legacy `fbc`/`fbp` names too).
2. Persist them on the booking/lead record alongside `client_ip_address`,
   `client_user_agent`, and the event source URL — call this the
   `attribution_snapshot`.
3. The later server event reads the snapshot back and reattaches all of it.

This is why attribution must be captured early and stored, not read at
conversion time.

## Event payload contract

```
POST https://graph.facebook.com/{API_VERSION}/{PIXEL_ID}/events
  ?access_token={ACCESS_TOKEN}

{
  "data": [{
    "event_name": "Lead" | "InitiateCheckout" | "Purchase",
    "event_time": <unix seconds>,
    "event_id": "<stable deterministic id>",
    "action_source": "website",            // or correct source if off-site
    "event_source_url": "<from snapshot>",
    "user_data": { em, ph, fn, ln, external_id (hashed),
                   client_ip_address, client_user_agent, fbc, fbp (clear) },
    "custom_data": { currency, value, ... }   // value in MAJOR units
  }],
  "test_event_code": "<only if env set>"
}
```

- Use an 8s timeout with an abort controller; treat timeout as a logged
  failure, not a thrown crash that breaks the booking.
- `value` is in major currency units (dollars), not cents.

## `event_id` strategy

Deterministic from a business identifier, so retries/replays dedup:

- `Lead` → lead UUID
- `InitiateCheckout` → checkout session id
- `Purchase` (deposit) → payment intent id (fallback: webhook event id)
- `Purchase` (remaining balance) → that payment intent id

Stable `event_id` reliably dedups **server-side retries and webhook
replays**. It only dedups **browser↔server** if the browser actually fires
the same event with the same `event_id` — in the source pattern it does not,
so that dedup does not occur. This is a conscious decision point, not a bug
to silently inherit (see SKILL.md "Before writing any code", item 3).

## Logging (must not leak PII)

Log structured stages: `attempting`, `payload`, `success`, `failed`,
`timeout`, `exception`. Pass `user_data` through a sanitizer that reduces it
to key names only before logging. Never log raw or even hashed PII values.
