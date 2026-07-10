# Senzai Digital Invitations Spoke

Next.js + Supabase spoke for event landing pages, RSVP management, reminders, payments and a private moderated photo dump.

## Current implementation

- Next.js App Router + strict TypeScript.
- Initial Supabase schema and RLS in `supabase/migrations/`.
- Stripe checkout and webhook-authoritative payment confirmation.
- Transactional `payment.succeeded` outbox emission.
- Senzai drainer with pending dark mode, retry backoff and poison-pill cutoff.
- RSVP modes: open, preloaded guest list and unique guest token.
- Companion limits per guest.
- Luxe-only private photo upload with guest token, terms acceptance and host moderation.

## Local setup

1. Copy `.env.example` to `.env.local` and fill the Supabase variables.
2. Apply migrations in numeric order to a new Supabase project.
3. Set `platform_admins` and create the first host membership using a trusted admin process.
4. Run `npm run dev`.

Package prices are intentionally nullable until the operator confirms them. Stripe checkout returns `package_not_for_sale` until a price is configured.

## Hub dark mode

Leave all `SENZAI_*` variables unset until the tenant credentials arrive. `business_events` remain pending and are not marked sent. Once all credentials are configured, call `/api/cron/senzai-drain` with `Authorization: Bearer $CRON_SECRET` to deliver the backlog.

## Required before production

- Provision Supabase, Stripe, Resend, Google and Meta credentials.
- Confirm brand name, domain, slogan and package prices.
- Add the final terms, privacy, content and refund policies after legal review.
- Validate RLS with separate admin, host, collaborator and anonymous test identities.
- Validate a real low-value Stripe payment and Senzai ingestion end to end.
