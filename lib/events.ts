export const EVENT_TYPES = [
  "birthday",
  "wedding",
  "baby_shower",
  "graduation",
  "corporate",
  "other",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const RSVP_MODES = ["open", "guest_list", "unique_token"] as const;
export type RsvpMode = (typeof RSVP_MODES)[number];

/** Earliest selectable event date: tomorrow (UTC), yyyy-mm-dd. */
export function minSelectableEventDate(): string {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

/** Curated common timezones shown first in the picker. */
export const COMMON_TIMEZONES = [
  "America/Mexico_City",
  "America/Cancun",
  "America/Monterrey",
  "America/Tijuana",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Bogota",
  "America/Lima",
  "America/Guayaquil",
  "America/Caracas",
  "America/Santiago",
  "America/Argentina/Buenos_Aires",
  "America/Sao_Paulo",
  "America/Guatemala",
  "America/El_Salvador",
  "America/Tegucigalpa",
  "America/Managua",
  "America/Costa_Rica",
  "America/Panama",
  "America/Santo_Domingo",
  "America/Puerto_Rico",
  "Europe/Madrid",
] as const;
