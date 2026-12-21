import type { RecipeVersion } from "@/lib/types";

export interface ScaleOptions {
  targetWaterGrams: number;
  targetRatio: number;
}

export function scaleRecipeVersion(
  version: RecipeVersion,
  options: ScaleOptions,
): RecipeVersion {
  const targetWater = Math.max(1, Math.round(options.targetWaterGrams));
  const ratio = Math.max(1, options.targetRatio);
  const scaledDose = Math.max(1, Math.round(targetWater / ratio));
  const factor = targetWater / Math.max(1, version.baseWaterGrams);

  const scaledSteps = version.steps.map((step) => ({
    ...step,
    // Keep amounts written in the text ("Add 75g of water") in step with the scaled targets.
    instruction:
      factor === 1
        ? step.instruction
        : step.instruction.replace(/(\d+(?:\.\d+)?)\s*g\b/g, (_, grams: string) => `${Math.round(Number(grams) * factor)}g`),
    targetWaterGrams:
      typeof step.targetWaterGrams === "number"
        ? Math.round(step.targetWaterGrams * factor)
        : step.targetWaterGrams,
  }));

  return {
    ...version,
    baseWaterGrams: targetWater,
    baseDoseGrams: scaledDose,
    steps: scaledSteps,
  };
}
