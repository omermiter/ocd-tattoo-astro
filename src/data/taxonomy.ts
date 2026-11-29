/**
 * The one place to edit categories, body parts, colour swatches and size buckets.
 * Keep category names to plain genre words (no trademarks). After changing CATEGORIES or BODY_PARTS,
 * update the matching `values:` lists in .pages.yml (`npm run check:cms` tells you if they drift).
 */
export const CATEGORIES = ['anime', 'games', 'comics', 'creatures', 'food', 'objects', 'symbols', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const BODY_PARTS = ['forearm', 'upper arm', 'shoulder', 'leg', 'calf', 'hand', 'chest', 'back', 'ribs', 'neck', 'other'] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

/** ~10 named swatches. Extracted colours snap to the nearest one (RGB distance). */
export const SWATCHES = [
  { name: 'red', hex: '#d93a5a' },
  { name: 'orange', hex: '#ff8a3d' },
  { name: 'yellow', hex: '#f2b33d' },
  { name: 'green', hex: '#4cc38a' },
  { name: 'teal', hex: '#3aa6a0' },
  { name: 'blue', hex: '#4f7df3' },
  { name: 'purple', hex: '#8f5bce' },
  { name: 'pink', hex: '#ff9ec0' },
  { name: 'brown', hex: '#8a5a3c' },
  { name: 'black/gray', hex: '#4a4a63' },
] as const;
export type ColorName = (typeof SWATCHES)[number]['name'];
export const COLOR_NAMES = SWATCHES.map((s) => s.name) as ColorName[];

/** Size buckets (cm). Adjust the cut-offs to the real sizes. */
export const SIZE_BUCKETS = [
  { id: 'tiny', label: 'Tiny ≤4 cm', min: 0, max: 4 },
  { id: 'small', label: 'Small 5–8 cm', min: 5, max: 8 },
  { id: 'medium', label: 'Medium 9–12 cm', min: 9, max: 12 },
  { id: 'large', label: 'Large 13+ cm', min: 13, max: Infinity },
] as const;
export const sizeBucket = (cm: number) => SIZE_BUCKETS.find((b) => cm >= b.min && cm <= b.max)?.id ?? 'large';
