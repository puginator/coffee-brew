import { tasteLabel, type BrewLogEntry } from "@/lib/brewLog";
import type { BrewStepType, Recipe, RecipeStep } from "@/lib/types";

export const HOLO_UNLOCK_BREWS = 3;

export type CardFinishTier = "base" | "stamped" | "holo" | "gold-holo";

export type BrewerArchetypeKey = "pour-over" | "immersion" | "pressure" | "batch";

export interface BrewerArchetype {
  key: BrewerArchetypeKey;
  label: string;
  pennantBg: string;
  ribbonBg: string;
  ribbonShadow: string;
  sunInner: string;
  sunMid: string;
  sunOuter: string;
}

export interface CupProfile {
  clarity: number;
  body: number;
  brightness: number;
}

export interface CardProgress {
  brewCount: number;
  bestRating: number | null;
  avgRating: number | null;
  lastTasteLabel: string | null;
  topNotes: string[];
  tier: CardFinishTier;
  isHolo: boolean;
  brewsToHolo: number;
}

const ARCHETYPES: Record<BrewerArchetypeKey, BrewerArchetype> = {
  "pour-over": {
    key: "pour-over",
    label: "Pour-Over",
    pennantBg: "#b93822",
    ribbonBg: "#1c5a4f",
    ribbonShadow: "#102e28",
    sunInner: "#fbe3b5",
    sunMid: "#e7a963",
    sunOuter: "#c96d38",
  },
  immersion: {
    key: "immersion",
    label: "Immersion",
    pennantBg: "#1d6a54",
    ribbonBg: "#243b53",
    ribbonShadow: "#101e2b",
    sunInner: "#f7e8be",
    sunMid: "#d4b572",
    sunOuter: "#8f8a4c",
  },
  pressure: {
    key: "pressure",
    label: "Pressure",
    pennantBg: "#235789",
    ribbonBg: "#8c2f27",
    ribbonShadow: "#4a1713",
    sunInner: "#f5e3c1",
    sunMid: "#d69d66",
    sunOuter: "#8f4b32",
  },
  batch: {
    key: "batch",
    label: "Batch Brew",
    pennantBg: "#b56b1d",
    ribbonBg: "#2f3e46",
    ribbonShadow: "#172024",
    sunInner: "#fce8c2",
    sunMid: "#e4b26f",
    sunOuter: "#b87439",
  },
};

export function getBrewerArchetype(brewer: string): BrewerArchetype {
  const normalized = brewer.toLowerCase();
  if (
    normalized.includes("aeropress") ||
    normalized.includes("espresso") ||
    normalized.includes("moka")
  ) {
    return ARCHETYPES.pressure;
  }
  if (
    normalized.includes("french") ||
    normalized.includes("clever") ||
    normalized.includes("switch")
  ) {
    return ARCHETYPES.immersion;
  }
  if (
    normalized.includes("aiden") ||
    normalized.includes("mr") ||
    normalized.includes("coffee brewer") ||
    normalized.includes("drip") ||
    normalized.includes("batch")
  ) {
    return ARCHETYPES.batch;
  }
  return ARCHETYPES["pour-over"];
}

export function getCupProfile(brewer: string): CupProfile {
  const normalized = brewer.toLowerCase();
  if (normalized.includes("chemex")) return { clarity: 5, body: 2, brightness: 5 };
  if (normalized.includes("v60")) return { clarity: 5, body: 2, brightness: 5 };
  if (normalized.includes("kalita") || normalized.includes("stagg")) {
    return { clarity: 4, body: 3, brightness: 4 };
  }
  if (normalized.includes("switch")) return { clarity: 4, body: 4, brightness: 4 };
  if (normalized.includes("clever")) return { clarity: 3, body: 4, brightness: 3 };
  if (normalized.includes("aeropress")) return { clarity: 3, body: 4, brightness: 4 };
  if (normalized.includes("french")) return { clarity: 2, body: 5, brightness: 2 };
  if (normalized.includes("moka")) return { clarity: 2, body: 5, brightness: 3 };
  if (normalized.includes("espresso")) return { clarity: 2, body: 5, brightness: 4 };
  if (normalized.includes("aiden")) return { clarity: 4, body: 3, brightness: 4 };

  const archetype = getBrewerArchetype(brewer).key;
  switch (archetype) {
    case "pour-over":
      return { clarity: 5, body: 2, brightness: 4 };
    case "immersion":
      return { clarity: 3, body: 5, brightness: 3 };
    case "pressure":
      return { clarity: 2, body: 5, brightness: 4 };
    default:
      return { clarity: 3, body: 3, brightness: 3 };
  }
}

export function formatMedallionRatio(waterGrams: number, doseGrams: number): string {
  if (doseGrams <= 0 || waterGrams <= 0) return "—";
  const ratio = waterGrams / doseGrams;
  return `1:${Math.round(ratio)}`;
}

export function toFahrenheit(tempC: number): number {
  return Math.round((tempC * 9) / 5 + 32);
}

export function summarizeCardProgress(
  recipe: Pick<Recipe, "id" | "slug">,
  logs: BrewLogEntry[],
): CardProgress {
  const matching = logs.filter(
    (entry) => entry.recipeId === recipe.id || entry.recipeSlug === recipe.slug,
  );

  const brewCount = matching.length;
  if (brewCount === 0) {
    return {
      brewCount: 0,
      bestRating: null,
      avgRating: null,
      lastTasteLabel: null,
      topNotes: [],
      tier: "base",
      isHolo: false,
      brewsToHolo: HOLO_UNLOCK_BREWS,
    };
  }

  let bestRating = 0;
  let ratingSum = 0;
  let hasBalancedFiveStar = false;
  const noteCounts = new Map<string, number>();

  for (const entry of matching) {
    if (entry.rating > bestRating) bestRating = entry.rating;
    ratingSum += entry.rating;
    if (entry.rating >= 5 && Math.abs(entry.taste) < 0.25) {
      hasBalancedFiveStar = true;
    }
    for (const note of entry.notes) {
      noteCounts.set(note, (noteCounts.get(note) ?? 0) + 1);
    }
  }

  const avgRating = Number((ratingSum / brewCount).toFixed(1));
  const sortedByDate = [...matching].sort(
    (a, b) => new Date(b.brewedAt).getTime() - new Date(a.brewedAt).getTime(),
  );
  const lastTasteLabel = tasteLabel(sortedByDate[0].taste);

  const topNotes = [...noteCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([note]) => note);

  let tier: CardFinishTier = "stamped";
  if (brewCount >= HOLO_UNLOCK_BREWS) {
    if (hasBalancedFiveStar || (brewCount >= 5 && avgRating >= 4.5)) {
      tier = "gold-holo";
    } else {
      tier = "holo";
    }
  }

  return {
    brewCount,
    bestRating,
    avgRating,
    lastTasteLabel,
    topNotes,
    tier,
    isHolo: tier === "holo" || tier === "gold-holo",
    brewsToHolo: Math.max(0, HOLO_UNLOCK_BREWS - brewCount),
  };
}

export interface StepVisualMeta {
  tag: string;
  kind: BrewStepType | "bloom";
}

export function getStepVisualMeta(step: RecipeStep): StepVisualMeta {
  if (step.type === "pour" && /\bbloom\b/i.test(step.instruction)) {
    return { tag: "BLOOM", kind: "bloom" };
  }
  switch (step.type) {
    case "prep":
      return { tag: "PREP", kind: "prep" };
    case "pour":
      return { tag: "POUR", kind: "pour" };
    case "wait":
      return { tag: "STEEP", kind: "wait" };
    case "stir":
      return { tag: "STIR", kind: "stir" };
    case "press":
      return { tag: "PRESS", kind: "press" };
    case "serve":
      return { tag: "SERVE", kind: "serve" };
    default:
      return { tag: "STEP", kind: "prep" };
  }
}

export function getTierLabel(tier: CardFinishTier, brewCount: number): string {
  switch (tier) {
    case "gold-holo":
      return "Gold Holo ★";
    case "holo":
      return "Holo Foil ★";
    case "stamped":
      return `Brewed ×${brewCount}`;
    default:
      return "Base Card";
  }
}

export interface CollectorRank {
  title: string;
  badge: string;
  nextHint: string;
}

export function getCollectorRank(totalBrews: number, holoCount: number): CollectorRank {
  if (holoCount >= 8 || totalBrews >= 35) {
    return {
      title: "Head Roaster",
      badge: "TIER V",
      nextHint: "Master of the Brew League deck.",
    };
  }
  if (holoCount >= 4 || totalBrews >= 18) {
    return {
      title: "Dialed In",
      badge: "TIER IV",
      nextHint: "Unlock 8 Holo cards to reach Head Roaster.",
    };
  }
  if (holoCount >= 1 || totalBrews >= 8) {
    return {
      title: "Home Barista",
      badge: "TIER III",
      nextHint: "Unlock 4 Holo cards to reach Dialed In.",
    };
  }
  if (totalBrews >= 1) {
    return {
      title: "Morning Regular",
      badge: "TIER II",
      nextHint: "Log 3 brews on one card to unlock your first Holo.",
    };
  }
  return {
    title: "Rookie Brewer",
    badge: "TIER I",
    nextHint: "Finish and log your first guided brew to stamp a card.",
  };
}
