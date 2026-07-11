/**
 * First-touch / last-touch marketing attribution.
 *
 * Captured client-side on landing and stored in a non-HttpOnly cookie so the
 * checkout route can snapshot it into `event_orders.attribution_snapshot` at
 * write time (see docs/PLAN.md — Fase 16). Contains only marketing params and
 * referrer/landing path — never PII.
 */

export const ATTRIBUTION_COOKIE = "senzai_attr";
const MAX_AGE_DAYS = 90;

/** URL query params we snapshot for ad attribution. */
export const TRACKED_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "ttclid",
  "msclkid",
] as const;

export type TrackedParam = (typeof TRACKED_PARAMS)[number];

export interface AttributionTouch {
  ts: string;
  landing_path: string;
  referrer: string | null;
  params: Partial<Record<TrackedParam, string>>;
}

export interface AttributionSnapshot {
  first: AttributionTouch;
  last: AttributionTouch;
}

/** Extract tracked marketing params from a URL search string. */
export function parseParams(search: string): Partial<Record<TrackedParam, string>> {
  const usp = new URLSearchParams(search);
  const out: Partial<Record<TrackedParam, string>> = {};
  for (const key of TRACKED_PARAMS) {
    const value = usp.get(key);
    if (value) out[key] = value.slice(0, 256);
  }
  return out;
}

function hasMarketingSignal(touch: AttributionTouch): boolean {
  return Object.keys(touch.params).length > 0 || Boolean(touch.referrer);
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  const maxAge = MAX_AGE_DAYS * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

/**
 * Merge the current visit into the stored attribution snapshot:
 * first-touch is written once; last-touch updates whenever a new visit
 * carries a marketing signal. Idempotent for direct/no-param revisits.
 */
export function captureAttribution(now: string = new Date().toISOString()): AttributionSnapshot | null {
  if (typeof window === "undefined") return null;

  const touch: AttributionTouch = {
    ts: now,
    landing_path: window.location.pathname,
    referrer: document.referrer ? new URL(document.referrer).hostname : null,
    params: parseParams(window.location.search),
  };

  const existingRaw = readCookie(ATTRIBUTION_COOKIE);
  let snapshot: AttributionSnapshot;

  if (!existingRaw) {
    snapshot = { first: touch, last: touch };
  } else {
    try {
      const existing = JSON.parse(existingRaw) as AttributionSnapshot;
      snapshot = {
        first: existing.first ?? touch,
        last: hasMarketingSignal(touch) ? touch : (existing.last ?? touch),
      };
    } catch {
      snapshot = { first: touch, last: touch };
    }
  }

  writeCookie(ATTRIBUTION_COOKIE, JSON.stringify(snapshot));
  return snapshot;
}
