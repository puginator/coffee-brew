import { describe, expect, it } from "vitest";
import {
  ALL_COLLECTIBLE_CARDS,
  ORIGIN_CARDS,
  PROCESS_CARDS,
  VARIETAL_CARDS,
  getCollectibleCard,
  getOriginCard,
  getProcessCard,
  getVarietalCard,
  getSuggestedNotesForBrew,
  summarizeCollectibleProgress,
} from "@/lib/collectibles";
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
    notes: ["Blueberry", "Jasmine"],
    comment: "",
    originId: "ethiopia",
    processId: "honey",
    brewedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}

describe("collectible origin, process & varietal cards", () => {
  it("ships the full AI-illustrated origin, process, and varietal decks", () => {
    expect(ORIGIN_CARDS).toHaveLength(18);
    expect(PROCESS_CARDS).toHaveLength(6);
    expect(VARIETAL_CARDS).toHaveLength(8);
    expect(ALL_COLLECTIBLE_CARDS).toHaveLength(32);

    const ids = new Set(ALL_COLLECTIBLE_CARDS.map((card) => `${card.kind}:${card.id}`));
    expect(ids.size).toBe(32);
    expect(ORIGIN_CARDS.some((card) => card.id === "yemen")).toBe(true);
    expect(ORIGIN_CARDS.some((card) => card.id === "mexico")).toBe(true);
    expect(getVarietalCard("gesha")?.imageUrl).toBe(
      "/assets/images/varietals/gesha.png",
    );
    expect(getCollectibleCard("pacamara")?.kind).toBe("varietal");

    for (const card of ALL_COLLECTIBLE_CARDS) {
      expect(card.tastingNotes.length).toBeGreaterThanOrEqual(3);
      expect(card.imageUrl).toMatch(
        /^\/assets\/images\/(origins|processes|varietals)\/.*\.png$/,
      );
    }
  });

  it("combines deduplicated tasting note suggestions for origin + process + varietal", () => {
    const notes = getSuggestedNotesForBrew("ethiopia", "honey", "gesha");
    expect(notes).toContain("Jasmine");
    expect(notes).toContain("Blueberry");
    expect(notes).toContain("Honey");
    expect(notes).toContain("Peach");
    expect(new Set(notes).size).toBe(notes.length);

    expect(getSuggestedNotesForBrew(null, "honey")).toEqual(
      getProcessCard("honey")?.tastingNotes,
    );
    expect(getSuggestedNotesForBrew("kenya", undefined)).toEqual(
      getOriginCard("kenya")?.tastingNotes,
    );
    expect(getSuggestedNotesForBrew(undefined, undefined, "bourbon")).toEqual(
      getVarietalCard("bourbon")?.tastingNotes,
    );
  });

  it("progresses through all 5 collectible variants as you brew more", () => {
    const ethiopia = getOriginCard("ethiopia")!;

    const uncharted = summarizeCollectibleProgress(ethiopia, []);
    expect(uncharted.tier).toBe("uncharted");
    expect(uncharted.isUnlocked).toBe(false);
    expect(uncharted.nextTier).toBe("first-press");
    expect(uncharted.brewsToNextTier).toBe(1);

    const firstPress = summarizeCollectibleProgress(ethiopia, [
      makeLog({ id: "1", rating: 4 }),
    ]);
    expect(firstPress.tier).toBe("first-press");
    expect(firstPress.isUnlocked).toBe(true);
    expect(firstPress.isFoil).toBe(false);
    expect(firstPress.nextTier).toBe("reserve");
    expect(firstPress.brewsToNextTier).toBe(2);

    const reserve = summarizeCollectibleProgress(ethiopia, [
      makeLog({ id: "1", rating: 4 }),
      makeLog({ id: "2", rating: 4, brewer: "Chemex" }),
      makeLog({ id: "3", rating: 4, brewer: "AeroPress" }),
    ]);
    expect(reserve.tier).toBe("reserve");
    expect(reserve.isFoil).toBe(true);
    expect(reserve.isHolo).toBe(false);
    expect(reserve.brewersUsed).toHaveLength(3);
    expect(reserve.nextTier).toBe("holo");
    expect(reserve.brewsToNextTier).toBe(2);

    const holo = summarizeCollectibleProgress(ethiopia, [
      makeLog({ id: "1", rating: 4 }),
      makeLog({ id: "2", rating: 4 }),
      makeLog({ id: "3", rating: 4 }),
      makeLog({ id: "4", rating: 4 }),
      makeLog({ id: "5", rating: 4 }),
    ]);
    expect(holo.tier).toBe("holo");
    expect(holo.isHolo).toBe(true);
    expect(holo.isGold).toBe(false);
    expect(holo.nextTier).toBe("mythic-gold");
    expect(holo.brewsToNextTier).toBe(5);

    const mythicViaFiveStar = summarizeCollectibleProgress(ethiopia, [
      makeLog({ id: "1", rating: 4 }),
      makeLog({ id: "2", rating: 4 }),
      makeLog({ id: "3", rating: 4 }),
      makeLog({ id: "4", rating: 4 }),
      makeLog({ id: "5", rating: 5, taste: 0.05 }),
    ]);
    expect(mythicViaFiveStar.tier).toBe("mythic-gold");
    expect(mythicViaFiveStar.isGold).toBe(true);
  });

  it("tracks varietal progress separately from origin and process", () => {
    const gesha = getVarietalCard("gesha")!;
    const progress = summarizeCollectibleProgress(gesha, [
      makeLog({
        id: "1",
        originId: "ethiopia",
        processId: "washed",
        varietalId: "gesha",
        notes: ["Jasmine"],
      }),
      makeLog({
        id: "2",
        originId: "panama",
        processId: "honey",
        varietalId: "bourbon",
        notes: ["Caramel"],
      }),
    ]);
    expect(progress.brewCount).toBe(1);
    expect(progress.tier).toBe("first-press");
    expect(progress.loggedNotes).toContain("Jasmine");
  });

  it("aggregates tasting notes across matching process logs", () => {
    const honey = getProcessCard("honey")!;
    const progress = summarizeCollectibleProgress(honey, [
      makeLog({ id: "1", originId: "ethiopia", processId: "honey", notes: ["Honey", "Jasmine"] }),
      makeLog({ id: "2", originId: "kenya", processId: "honey", notes: ["Honey", "Cherry"] }),
      makeLog({ id: "3", originId: "colombia", processId: "honey", notes: ["Caramel"] }),
    ]);
    expect(progress.brewCount).toBe(3);
    expect(progress.loggedNotes[0]).toBe("Honey");
  });
});
