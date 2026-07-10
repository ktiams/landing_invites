# Trigger architectures — where to fire the server-side conversion

The payload contract (see `meta-capi-pattern.md`) is identical across
variants. What changes is **who emits it and when**. Pick the variant that
matches the target site. Getting this wrong is the most common replication
failure, because the source implementation hardcodes Variant A.

## How to choose

Ask: *at what exact moment, and in which system, does the conversion become
true?* Follow the money, not the UI.

- The app itself runs the checkout and gets a payment webhook → **Variant A**.
- Payment/booking is confirmed outside the app — an external payment link, a
  calendar/booking tool, a CRM stage, or an automation platform
  (n8n / Make / Zapier) → **Variant B**.

A site can be mixed: a soft `Lead` from an on-site form (Variant A style) and
the paid `Purchase` confirmed in a CRM/automation (Variant B). That is fine —
each conversion uses whichever variant matches where *it* is confirmed.

## Variant A — on-site checkout with a payment webhook

The source pattern. The app owns checkout (Stripe-like) and receives a
server webhook on payment success.

- `Lead` → from the API route that persists the lead (after DB insert).
- `InitiateCheckout` → from the route that creates the checkout session;
  read `_fbc`/`_fbp` here and write the `attribution_snapshot`.
- `Purchase` → from the payment-success webhook (`checkout.session.completed`
  or equivalent). The webhook has no cookies → reattach from the snapshot.
- Second `Purchase` for a remaining balance → from the off-session payment
  success for that balance.

All `action_source: "website"`. `event_id` from the business ids in
`meta-capi-pattern.md`.

## Variant B — confirmed off-site / in CRM / in an automation layer

The conversion truth lives outside the app. Do not invent a fake webhook in
the app; fire from the step that actually marks the booking paid/won.

Typical shape:

1. The site still loads the browser Pixel + GA4 and still captures the
   `attribution_snapshot` (UTM, `_fbc`/`_fbp`, ip, ua, source url) at the
   earliest cookie-bearing interaction, and ships it with the lead/booking
   into the CRM/automation as custom fields.
2. The conversion fires from the automation/CRM step that represents the
   real conversion:
   - CRM stage change to "deposit paid" / "won", or
   - payment-provider callback handled by the automation, or
   - booking tool's "appointment confirmed + paid" event.
3. That automation step performs the same `POST .../events` call, building
   `user_data` from the CRM-stored snapshot fields, hashing PII there, with
   the same deterministic `event_id` (e.g. the CRM record id or payment id).

Set `action_source` honestly: `"website"` only if the conversion genuinely
originated on the site; otherwise use the source that matches (e.g.
`"system_generated"` style sources for backend-confirmed events) per current
Meta guidance.

Key risk in Variant B: the snapshot must travel **from the site into the
CRM/automation as data**, because the emitter no longer has request cookies.
If the booking enters the CRM without the snapshot fields, match quality
collapses and no amount of later wiring recovers it. Verify the snapshot
round-trips end to end before trusting the numbers.

### B.1 — Multiple payment paths: converge on ONE CRM trigger

When a site has more than one way to pay (e.g. an automated card/PayPal
button AND a manual transfer the owner reconciles by hand), do NOT build one
conversion emitter per payment method. Pick a single CRM stage — "deposit
paid" / "won" — as the only source of truth, and fire the conversion from
the automation triggered by *that stage change*. Each payment path's only job
is to move the record into that stage:

- Automated path (PayPal/Stripe-like): provider webhook → automation →
  advance the CRM stage.
- Manual path (bank/instant transfer the owner verifies): owner marks it in
  the CRM/dashboard → same stage change.

Both converge on one emitter, one payload contract, one place to debug.

### B.2 — Delayed / human-in-the-loop confirmation

When confirmation is a human action (the owner validating a manual transfer),
it can happen hours or days after the customer interaction. Two consequences:

- **`event_time` must be the actual confirmation time**, not when the
  workflow runs. Use the provider webhook timestamp, or the moment the owner
  marked it paid. Meta accepts events up to ~7 days old; firing late is fine
  if `event_time` is honest.
- **All match identifiers come from the stored snapshot**, never from the
  firing context — at confirmation time there is no session, no cookies, no
  browser. The snapshot fields persisted on the CRM record at lead creation
  are the only `user_data` you will ever have. This makes B.1's "snapshot
  must round-trip into the CRM" not just important but the single point of
  failure for the whole funnel. Test it first, before anything else.

## GA4 in either variant

GA4's monetary `purchase` is a browser event on the confirmation page. In
Variant B where there is no on-site confirmation page (payment happens
elsewhere), either:

- send the GA4 `purchase` via **Measurement Protocol** from the same
  automation step (server-side GA4), or
- ensure the user lands on an on-site confirmation/thank-you page after the
  external payment and fire `purchase` there with `sessionStorage` dedup.

Decide this explicitly; don't assume a confirmation page exists.
