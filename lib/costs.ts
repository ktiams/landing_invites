/** Cost category keys — labels live in the i18n dictionaries (`costs.categories`). */
export const COST_CATEGORIES = [
  "venue",
  "food",
  "drinks",
  "decor",
  "music",
  "photo",
  "invitations",
  "other",
] as const;

export type CostCategory = (typeof COST_CATEGORIES)[number];
