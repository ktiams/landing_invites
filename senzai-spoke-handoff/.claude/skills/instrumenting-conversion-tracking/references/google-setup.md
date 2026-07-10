# Google setup — GA4 (gtag direct) + Google Ads via import

## GA4 loading: gtag.js direct, not GTM

Load gtag.js directly. GTM may be wired but stays dormant unless a container
id is set — do not route events through a dataLayer the app never pushes to.

```
<script async src="https://www.googletagmanager.com/gtag/js?id={GA_ID}">
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '{GA_ID}');
```

Resolve `{GA_ID}` from env. If you find a hardcoded `G-…` fallback in source,
treat it as a smell: real Measurement IDs should not be committed. Replace
with an env var; do not propagate the hardcode to the new project.

GA4 property setup notes that bite later:

- **Reporting time zone** must be the business's real operating zone. GA4
  does not recompute history after a change — wrong zone permanently skews
  day-bucketing and attribution. Set it correctly at creation.
- **Currency**: set to the business's billing currency at creation.
- **Enhanced measurement**: keep on, but ensure no PII reaches Google via URL
  params or form-interaction capture (real risk on sites that put
  name/email/phone in query strings). Add "verify events carry no PII" to
  the pre-live checklist.
- The data stream **Website URL** can be edited later without data loss;
  prefer setting the final production domain even while developing on a
  temporary host — the Measurement ID is the same regardless.

## Canonical client event set

Emit snake_case events through the `track()` adapter, with tenant/funnel
context attached to every one. Typical funnel set:

`page_view`, `cta_clicked`, `booking_started`, `booking_step_view`,
`booking_step_completed`, `checkout_started`, `booking_completed`,
`contact_form_submit`, `social_click`, plus GA4 ecommerce `purchase`.

`purchase` carries `transaction_id`, `value` (major units), `currency`,
`items`, plus the normalized acquisition context. Guard it with
`sessionStorage` dedup so a confirmation-page refresh doesn't recount.

## Google Ads: no own tag

Do not add a Google Ads conversion tag (`AW-…` / `gtag('event','conversion')`
/ conversion labels). That duplicates signal against the GA4 path. Instead,
all of this is **platform configuration, not code**:

1. In GA4, mark the conversion event(s) (`booking_completed` /
   `purchase` / `checkout_started` as appropriate) as conversions.
2. Link the GA4 property to the Google Ads account.
3. Import the GA4 conversions into Google Ads.
4. Enable GCLID auto-tagging in Google Ads.
5. Record at least one test conversion and confirm it lands in Google Ads.

Because this lives in the platforms, it leaves no trace in the repo —
explicitly verify it was actually done and tested; a clean repo does NOT
mean the Google Ads side is complete.

## Acquisition context

Capture `utm_*` on entry, normalize source/medium to a canonical vocabulary,
store in a project-namespaced `sessionStorage` key so it survives payment
redirects. Decide explicitly whether to also persist `gclid`/`fbclid`
client-side or rely on Google Ads auto-tagging + the server-side `_fbc`/`_fbp`
bridge. The source pattern only persists `utm_*` — if the new project needs
`gclid` for offline/CRM attribution, that is an addition you must make, not
something the pattern gives you for free.
