import legacyCards from "@/data/legacyCards.json";

export interface WaterRange {
  min: number;
  max: number;
}

// Cards created from scratch have no known brewer, so allow anything sensible.
const DEFAULT_RANGE: WaterRange = { min: 100, max: 2000 };

const rangeByBrewer = new Map<string, WaterRange>(
  legacyCards.map((card) => [card.name, { min: card.waterRangeGrams[0], max: card.waterRangeGrams[1] }]),
);

/** Water amounts this brewer can make. Remixes keep their brewer name, so they inherit the limits. */
export function getWaterRange(brewer: string, baseWaterGrams: number): WaterRange {
  const range = rangeByBrewer.get(brewer) ?? DEFAULT_RANGE;
  // The recipe's own amount always fits, even if someone edited it past the brewer's usual range.
  return { min: Math.min(range.min, baseWaterGrams), max: Math.max(range.max, baseWaterGrams) };
}

/** Moka pots and espresso baskets make one size; scaling them makes no sense. */
export function isFixedSize(range: WaterRange): boolean {
  return range.min === range.max;
}

export function clampWater(grams: number, range: WaterRange): number {
  if (!Number.isFinite(grams)) return range.min;
  return Math.min(range.max, Math.max(range.min, Math.round(grams)));
}
