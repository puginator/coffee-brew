import { describe, expect, it } from "vitest";
import {
  HOLO_UNLOCK_BREWS,
  formatMedallionRatio,
  getBrewerArchetype,
  getCollectorRank,
  getCupProfile,
  getStepVisualMeta,
  summarizeCardProgress,
} from "@/lib/cards";
import type { BrewLogEntry } from "@/lib/brewLog";

function makeLog(overrides: Partial<BrewLogEntry> = {}): BrewLogEntry {
  return {
    id: "log-1",
    recipeId: "seed-hario-v60",
    recipeSlug: "hario-v60",
    recipeTitle: "Hario V60",
    brewer: "Hario V60",
    coverImageUrl: "/assets/images/HarioV60.png",
    waterGrams: 400,
    doseGrams: 28,
    rating: 4,
    taste: 0,
    notes: ["Blueberry", "Caramel"],
    comment: "",
    brewedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}

describe("card archetypes & holo progression", () => {
  it("maps brewers to cohesive archetypes", () => {
    expect(getBrewerArchetype("Hario V60").key).toBe("pour-over");
    expect(getBrewerArchetype("AeroPress").key).toBe("pressure");
    expect(getBrewerArchetype("French Press").key).toBe("immersion");
    expect(getBrewerArchetype("Fellow Aiden").key).toBe("batch");
  });

  it("formats compact medallion ratio safely", () => {
    expect(formatMedallionRatio(400, 28)).toBe("1:14");
    expect(formatMedallionRatio(36, 18)).toBe("1:2");
    expect(formatMedallionRatio(400, 0)).toBe("—");
  });

  it("unlocks stamped at 1-2 brews, holo at 3 brews, and gold-holo with a 5-star balanced cup", () => {
    const recipe = { id: "seed-hario-v60", slug: "hario-v60" };

    const base = summarizeCardProgress(recipe, []);
    expect(base.tier).toBe("base");
    expect(base.isHolo).toBe(false);
    expect(base.brewsToHolo).toBe(HOLO_UNLOCK_BREWS);

    const stamped = summarizeCardProgress(recipe, [makeLog({ id: "1" })]);
    expect(stamped.tier).toBe("stamped");
    expect(stamped.isHolo).toBe(false);
    expect(stamped.brewsToHolo).toBe(2);

    const holo = summarizeCardProgress(recipe, [
      makeLog({ id: "1", rating: 4 }),
      makeLog({ id: "2", rating: 4 }),
      makeLog({ id: "3", rating: 4 }),
    ]);
    expect(holo.tier).toBe("holo");
    expect(holo.isHolo).toBe(true);
    expect(holo.brewsToHolo).toBe(0);

    const gold = summarizeCardProgress(recipe, [
      makeLog({ id: "1", rating: 4, notes: ["Caramel"] }),
      makeLog({ id: "2", rating: 4, notes: ["Caramel", "Blueberry"] }),
      makeLog({ id: "3", rating: 5, taste: 0.05, notes: ["Blueberry", "Caramel", "Honey"] }),
    ]);
    expect(gold.tier).toBe("gold-holo");
    expect(gold.isHolo).toBe(true);
    expect(gold.bestRating).toBe(5);
    expect(gold.topNotes[0]).toBe("Caramel");
  });

  it("returns distinct cup profile ratings per brewer", () => {
    expect(getCupProfile("Chemex")).toEqual({ clarity: 5, body: 2, brightness: 5 });
    expect(getCupProfile("French Press")).toEqual({ clarity: 2, body: 5, brightness: 2 });
    expect(getCupProfile("Espresso")).toEqual({ clarity: 2, body: 5, brightness: 4 });
  });

  it("computes collector ranks cleanly across progression milestones", () => {
    expect(getCollectorRank(0, 0).title).toBe("Rookie Brewer");
    expect(getCollectorRank(2, 0).title).toBe("Morning Regular");
    expect(getCollectorRank(3, 1).title).toBe("Home Barista");
    expect(getCollectorRank(12, 4).title).toBe("Dialed In");
    expect(getCollectorRank(24, 8).title).toBe("Head Roaster");
  });

  it("recognizes bloom pours for the card-back brew blueprint", () => {
    const bloom = getStepVisualMeta({
      id: "s1",
      versionId: "v1",
      stepOrder: 1,
      type: "pour",
      instruction: "Add 50g water and let bloom for 30 seconds.",
    });
    expect(bloom).toEqual({ tag: "BLOOM", kind: "bloom" });
  });
});
