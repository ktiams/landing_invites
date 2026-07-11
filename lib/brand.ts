/**
 * Central brand configuration.
 *
 * PENDING DECISIONS (see docs/PLAN.md — Fase 2): commercial name, slogan,
 * logo, domain and final legal contact. Everything here is a placeholder so
 * the whole app can be rebranded from one file once decisions are locked.
 */
export const brand = {
  /** TODO(brand): replace with the confirmed commercial name. */
  name: "Senzai Invitations",
  shortName: "Senzai",
  /** TODO(brand): confirm the tagline. */
  tagline: {
    es: "Cada momento merece ser recordado.",
    en: "Every moment deserves to be remembered.",
  },
  /** TODO(brand): point to the real production domain. */
  domain: "senzai.events",
  supportEmail: "hola@senzai.events",
  social: {
    instagram: "#",
    whatsapp: "#",
  },
} as const;
