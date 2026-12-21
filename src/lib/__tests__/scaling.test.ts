import { describe, expect, it } from "vitest";
import { clampWater, getWaterRange, isFixedSize } from "@/lib/brew/capacity";
import { scaleRecipeVersion } from "@/lib/brew/scaling";
import { buildSeedRecipes } from "@/lib/data/legacy";

const seeds = buildSeedRecipes();
const seed = (title: string) => {
  const recipe = seeds.find((entry) => entry.title === title)!;
  return { recipe, version: recipe.versions[0] };
};

describe("brewer capacity", () => {
  it("limits scaling to what the brewer holds", () => {
    const { recipe, version } = seed("Hario V60");
    const range = getWaterRange(recipe.brewer, version.baseWaterGrams);
    expect(range).toEqual({ min: 200, max: 500 });
    expect(clampWater(2000, range)).toBe(500);
    expect(clampWater(50, range)).toBe(200);
    expect(clampWater(Number.NaN, range)).toBe(200);
  });

  it("treats moka pot and espresso as fixed size", () => {
    for (const title of ["Moka Pot", "Espresso"]) {
      const { recipe, version } = seed(title);
      expect(isFixedSize(getWaterRange(recipe.brewer, version.baseWaterGrams))).toBe(true);
    }
    const { recipe, version } = seed("Chemex");
    expect(isFixedSize(getWaterRange(recipe.brewer, version.baseWaterGrams))).toBe(false);
  });

  it("gives every built-in card a range that contains its own recipe", () => {
    for (const recipe of seeds) {
      const version = recipe.versions[0];
      const range = getWaterRange(recipe.brewer, version.baseWaterGrams);
      expect(range.min).toBeLessThanOrEqual(version.baseWaterGrams);
      expect(range.max).toBeGreaterThanOrEqual(version.baseWaterGrams);
    }
  });

  it("falls back to a wide range for unknown brewers", () => {
    expect(getWaterRange("Pour Over", 350)).toEqual({ min: 100, max: 2000 });
  });
});

describe("scaleRecipeVersion", () => {
  it("scales pour targets and the grams written in instructions", () => {
    const { version } = seed("Chemex");
    const doubled = scaleRecipeVersion(version, { targetWaterGrams: 900, targetRatio: 15 });
    const bloom = doubled.steps.find((step) => step.instruction.includes("bloom"))!;
    expect(bloom.targetWaterGrams).toBe(Math.round(75 * (900 / 660)));
    expect(bloom.instruction).toContain(`${Math.round(75 * (900 / 660))}g`);
    expect(bloom.instruction).not.toContain("75g");
    expect(doubled.baseDoseGrams).toBe(60);
  });

  it("leaves temperatures and unscaled text alone", () => {
    const { version } = seed("Chemex");
    const same = scaleRecipeVersion(version, { targetWaterGrams: version.baseWaterGrams, targetRatio: 15 });
    expect(same.steps.map((step) => step.instruction)).toEqual(version.steps.map((step) => step.instruction));
    const scaled = scaleRecipeVersion(version, { targetWaterGrams: 330, targetRatio: 15 });
    expect(scaled.steps[0].instruction).toBe("Heat Water to 205°F");
  });
});
