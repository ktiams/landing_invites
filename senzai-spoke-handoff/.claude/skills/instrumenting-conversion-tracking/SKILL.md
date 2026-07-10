---
name: instrumenting-conversion-tracking
description: >-
  Instrument a web project so Meta Ads and Google can reliably track
  conversions (Meta Pixel + Conversions API, GA4, Google Ads via GA4 import).
  Use this whenever the user wants to set up, replicate, audit, or fix
  ad-conversion tracking on a client site, mentions a Pixel, Conversions API
  (CAPI), GA4, "tracking events", "conversion tracking", attribution, or
  porting an existing tracking setup to a new project — even if they don't
  name the platforms explicitly. Especially relevant for booking/lead/payment
  funnels where the real conversion is a deposit or paid booking. Treat this
  skill as the source of truth over memory of how tracking "usually" works.
---

# Instrumenting conversion tracking (Meta + Google)

This skill replicates a battle-tested, server-side-first conversion tracking
architecture onto a new site. It was distilled from a real implementation
(a booking funnel where free consultations are soft conversions and a paid
deposit is the full conversion). It is written for **replication**, not
documentation: follow the steps, but adapt the conversion *trigger point* to
the target site's actual architecture — that adaptation is the whole job.

## The one idea that matters most

This architecture is **CAPI-first / browser-light**. The browser Pixel fires
only `PageView`. Every real conversion (`Lead`, `InitiateCheckout`,
`Purchase`) is sent **server-side** from the place where the conversion is
actually confirmed. GA4's monetary `purchase` fires on the confirmation page
after payment redirect.

Why: browser pixels are degraded by ad blockers, iOS/ITP, and consent loss.
Server-side events fired from the system of record are reliable and
deduplicatable. The hard, valuable part of this skill is **locating the
conversion trigger in the target architecture and firing from there** — not
pasting tags in `<head>`, which is the easy, generic part.

## Before writing any code: resolve these

Do not skip. Each one silently corrupts the result if guessed.

1. **Which branch/codebase is production?** Tracking often lives on a
   divergent lineage. Confirm the actually-deployed branch before reading or
   copying anything. State it explicitly in your plan.
2. **Where is the conversion confirmed?** Map each event to the exact moment
   it becomes true in *this* site's flow. See "Identify the trigger point".
3. **Browser↔server dedup: replicate as-is or close the gap?** The source
   pattern is CAPI-only — the browser never fires `Lead`/`Purchase`, so the
   documented "dedup against the browser event" never actually happens. Decide
   consciously: keep CAPI-only (simpler, robust) or also fire the browser
   event with the *same* `event_id`. Do not inherit the ambiguity silently.
4. **Consent posture.** The source pattern has no Consent Mode / cookie
   banner; tags fire unconditionally. This is acceptable only for traffic
   with no GDPR/ePrivacy exposure. State the assumption ("US/local traffic
   only, no consent gating") explicitly, or implement Consent Mode v2.
5. **Test event code hygiene.** A `*_TEST_EVENT_CODE` left set in production
   misroutes events to Test Events. Treat removal/verification as a required
   pre-live step, not a footnote.

## Core procedure

Work in this order. Tags are step 1–3; the real work is step 4 onward.

1. **Resolve every ID from environment, never hardcode.** Pixel ID, GA4
   Measurement ID, GTM ID, CAPI access token in env vars (`NEXT_PUBLIC_*`
   for client, secret/server-only for tokens). Render each tag only if its ID
   is present. (Exception you may see in source code: a hardcoded GA4 ID
   fallback — treat that as a smell to fix, not a pattern to copy.)
2. **Inject base tags in `<head>`** with each platform's official async
   loader (in Next.js: `next/script` with `strategy="afterInteractive"`),
   plus the `<noscript>` fallbacks (Meta image-pixel, GTM iframe).
3. **SPA PageView separately.** In client-routed apps, a small component that
   listens to route changes and re-fires `PageView`, skipping the first
   render (already covered by the pixel init).
4. **Identify the conversion trigger point** (see next section) and fire the
   server-side conversion from there.
5. **Centralize client events behind an adapter** (`track(name, params)`) so
   swapping GA4↔GTM is adding an adapter, not editing call sites.
6. **Attach tenant/funnel context to every event** via one shared
   `buildPayload` for schema consistency.
7. **Capture acquisition context on entry, persist in `sessionStorage`** so
   UTM/attribution survive the payment redirect. Normalize source/medium to a
   canonical vocabulary. Decide explicitly whether to also persist
   `gclid`/`fbclid` client-side or rely on Google Ads auto-tagging + `_fbc`.
8. **Money conversions server-side too** (Conversions API / Measurement
   Protocol), fired from the system of record, not only the browser.
9. **Hash PII (SHA-256) before sending** to CAPI; normalize first
   (lowercase/trim; digits-only phone) then hash. See
   `references/meta-capi-pattern.md`.
10. **Bridge `_fbc`/`_fbp` cookie → snapshot → server event.** The webhook /
    backend that fires `Purchase` usually has no browser cookies; read the
    cookies at checkout time and persist them on the booking record so the
    server event can reattach them. See `references/meta-capi-pattern.md`.
11. **Stable, deterministic `event_id` per conversion** (payment/session/lead
    id) to dedup retries and webhook replays. If closing the browser↔server
    dedup gap (decision #3), the browser must fire the *same* event with the
    *same* `event_id`.
12. **Client-side revenue dedup** via `sessionStorage` so a refresh of the
    confirmation page doesn't recount the purchase.
13. **Structured, PII-sanitized server diagnostics** plus `test_event_code`
    support to validate in Events Manager / DebugView before going live.
14. **Google Ads with no own tag.** Do not add a Google Ads conversion tag.
    Mark the GA4 conversion event(s) as conversions → link GA4 ↔ Google Ads →
    import the GA4 conversions + enable GCLID auto-tagging. This is platform
    config, not code. See `references/google-setup.md`.
15. **Validate the full funnel before opening campaigns** — see the
    pre-live checklist below.

## Identify the trigger point (the adaptation that makes this reusable)

The source pattern fires server-side conversions from **Next.js API routes +
a Stripe webhook**. Most target sites differ. Do not copy the Stripe webhook;
find the equivalent moment and fire from there. Read
`references/trigger-architectures.md` and pick the matching variant:

- **Variant A — on-site checkout with a payment webhook** (Stripe-like, app
  owns the checkout): maps 1:1 to the source. `InitiateCheckout` on session
  creation, `Purchase` on the payment-success webhook.
- **Variant B — payment/booking confirmed off-site or in a CRM/automation
  layer** (e.g. external payment link, calendar/booking tool, CRM stage, an
  n8n/Make workflow): the conversion is confirmed *outside* the app. Fire the
  CAPI event from the automation/CRM step that marks the booking paid/won,
  not from an app route. Same payload contract, different emitter. If there
  are multiple payment paths (e.g. an automated button AND a manual transfer
  the owner verifies by hand), converge them on ONE CRM "paid" stage and fire
  once from there — do not build an emitter per payment method. See B.1/B.2.

Map each conversion explicitly for the target before coding:

```
Free consultation booked  -> soft conversion (Lead / Schedule), no value
Tattoo booked + deposit   -> Purchase (full conversion), value = deposit
Remaining balance paid    -> Purchase (second), value = balance  [if applies]
```

`action_source` is `website` for on-site events; choose the correct
`action_source` for off-site/CRM-originated events.

## Pre-live validation checklist

Do all of these before any campaign spends money:

- GA4 **DebugView** shows `page_view` and the conversion event with correct
  params (value in major units, currency, transaction_id).
- Meta **Events Manager → Test Events** receives `Lead` and `Purchase` with a
  test event code, user_data populated, PII shown as hashed.
- **Tag Assistant** confirms GA4 loads and fires on the live domain.
- One **real test conversion** end to end (a low-value live checkout or the
  real booking+deposit path), confirmed in GA4 realtime and Events Manager.
- Google Ads shows the **imported GA4 conversion** and GCLID auto-tagging is
  on; at least one test conversion recorded.
- `*_TEST_EVENT_CODE` **removed/unset in production env** and re-verified.
- Domain **verified** in the Meta Business Portfolio that owns the Pixel
  (required for the new domain; portfolio-level setting).

## Variables to fill per project

Keep these as the project-specific layer (everything else is reusable):

- GA4 Measurement ID, Meta Pixel ID, CAPI access token + API version,
  optional GTM container ID, optional session-replay project id.
- Tenant config: `tenant_name`, `app_name`, `funnel_name`.
- Attribution `sessionStorage` key (namespace it per project).
- Business-event → conversion mapping and the route/automation that fires
  each (this is Variant A vs B).
- The Business Portfolio that owns the Pixel + the production domain to
  verify in it.

## Reference files

Read these when you reach the relevant step; they hold the code-level detail
kept out of this file on purpose:

- `references/meta-capi-pattern.md` — server-side Conversions API: payload
  contract, SHA-256 PII hashing + normalization, the `_fbc`/`_fbp`
  cookie→snapshot→server bridge, `event_id`, timeouts, sanitized logging.
- `references/trigger-architectures.md` — Variant A (on-site webhook) vs
  Variant B (off-site / CRM / n8n) with how to wire each, and how to choose.
- `references/google-setup.md` — GA4 via gtag direct (not GTM), the canonical
  client event set, and the no-own-tag Google Ads path (mark conversion →
  link → import → GCLID auto-tagging).
