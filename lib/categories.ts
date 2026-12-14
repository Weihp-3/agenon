/**
 * Icons a category may use. The glyphs come from the open-source Lucide set
 * (ISC licence) and live in components/icon.tsx next to the warung glyphs.
 */
export const CATEGORY_ICONS = [
  "box",
  "egg",
  "apple",
  "milk",
  "coffee",
  "wheat",
  "carrot",
  "fish",
  "cup-soda",
  "cookie",
  "pizza",
  "cake",
  "ice-cream",
  "croissant",
  "salad",
  "water",
  "utensils",
  "oil",
  "spray-can",
  "snack",
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export function isCategoryIcon(value: string): value is CategoryIcon {
  return (CATEGORY_ICONS as readonly string[]).includes(value);
}
