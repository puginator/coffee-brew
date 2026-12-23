"use client";

import { nanoid } from "nanoid";
import { buildSeedRecipes } from "@/lib/data/legacy";
import {
  loadCustomRecipes,
  loadShareLinks,
  saveCustomRecipes,
  saveShareLinks,
} from "@/lib/data/local-storage";
import { isConvexConfigured } from "@/lib/config";
import { convexMutation, convexMutationOrThrow, convexQuery } from "@/lib/convex/client";
import { recipeSchema } from "@/lib/schemas";
import type { Recipe, RecipeVersion, ShareLink } from "@/lib/types";

const seedRecipes = buildSeedRecipes();

function getAllLocalRecipes(): Recipe[] {
  const custom = loadCustomRecipes();
  return [...seedRecipes, ...custom];
}

function getPublicLocalRecipes(): Recipe[] {
  return getAllLocalRecipes().filter((recipe) => recipe.isPublic);
}

function dedupeById(recipes: Recipe[]): Recipe[] {
  const map = new Map<string, Recipe>();
  recipes.forEach((recipe) => map.set(recipe.id, recipe));
  return Array.from(map.values());
}

function normalizeRecipe(recipe: Recipe): Recipe {
  const sortedVersions = recipe.versions
    .map((version) => ({
      ...version,
      steps: [...version.steps].sort((a, b) => a.stepOrder - b.stepOrder),
    }))
    .sort((a, b) => b.versionNumber - a.versionNumber);

  return recipeSchema.parse({
    ...recipe,
    versions: sortedVersions,
    updatedAt: new Date().toISOString(),
  });
}

export async function listPublicRecipes(): Promise<Recipe[]> {
  if (isConvexConfigured) {
    const data = await convexQuery<Recipe[]>("recipes:listPublicRecipes", {});
    if (data?.length) {
      return dedupeById([...seedRecipes, ...data]);
    }
  }

  return getPublicLocalRecipes();
}

export async function listRecipesByOwner(ownerId: string): Promise<Recipe[]> {
  if (isConvexConfigured) {
    const data = await convexQuery<Recipe[]>("recipes:listRecipesByOwner", { ownerId });
    if (data) {
      return data;
    }
  }

  return loadCustomRecipes().filter((recipe) => recipe.ownerId === ownerId);
}

export async function getRecipeBySlug(slug: string): Promise<Recipe | null> {
  // Built-in cards win, so a user recipe can't take over a seed slug.
  const seed = seedRecipes.find((recipe) => recipe.slug === slug);
  if (seed) return seed;

  if (isConvexConfigured) {
    const data = await convexQuery<Recipe | null>("recipes:getRecipeBySlug", { slug });
    if (data) {
      return data;
    }
  }

  const allRecipes = getAllLocalRecipes();
  return allRecipes.find((recipe) => recipe.slug === slug) ?? null;
}

export async function getRecipeById(id: string): Promise<Recipe | null> {
  if (isConvexConfigured) {
    const data = await convexQuery<Recipe | null>("recipes:getRecipeById", { id });
    if (data) {
      return data;
    }
  }

  return getAllLocalRecipes().find((recipe) => recipe.id === id) ?? null;
}

export async function saveRecipeDraft(recipe: Recipe, ownerId: string): Promise<Recipe> {
  const normalized = normalizeRecipe({ ...recipe, ownerId });

  if (isConvexConfigured) {
    const saved = await convexMutationOrThrow<Recipe>("recipes:saveRecipeDraft", {
      recipe: normalized,
      ownerId,
    });
    return normalizeRecipe(saved);
  }

  const custom = loadCustomRecipes();
  const existing = custom.findIndex((entry) => entry.id === normalized.id);
  if (existing >= 0) {
    custom[existing] = normalized;
  } else {
    custom.unshift(normalized);
  }
  saveCustomRecipes(custom);
  return normalized;
}

export async function publishRecipe(recipeId: string, ownerId: string): Promise<Recipe | null> {
  if (isConvexConfigured) {
    const published = await convexMutation<Recipe | null>("recipes:publishRecipe", {
      recipeId,
      ownerId,
    });

    return published ? normalizeRecipe(published) : null;
  }

  const recipe = await getRecipeById(recipeId);
  if (!recipe || recipe.ownerId !== ownerId) return null;

  const localPublished = await saveRecipeDraft({ ...recipe, isPublic: true }, ownerId);
  return localPublished;
}

export async function unpublishRecipe(recipeId: string, ownerId: string): Promise<void> {
  if (isConvexConfigured) {
    await convexMutationOrThrow("recipes:unpublishRecipe", { recipeId });
    return;
  }

  saveCustomRecipes(
    loadCustomRecipes().map((recipe) =>
      recipe.id === recipeId && recipe.ownerId === ownerId
        ? { ...recipe, isPublic: false, updatedAt: new Date().toISOString() }
        : recipe,
    ),
  );
}

export async function deleteRecipe(recipeId: string, ownerId: string): Promise<void> {
  if (isConvexConfigured) {
    await convexMutationOrThrow("recipes:deleteRecipe", { recipeId });
    return;
  }

  const isTarget = (recipe: Recipe) => recipe.id === recipeId && recipe.ownerId === ownerId;
  const custom = loadCustomRecipes();
  if (!custom.some(isTarget)) return;
  saveCustomRecipes(custom.filter((recipe) => !isTarget(recipe)));
  saveShareLinks(loadShareLinks().filter((link) => link.recipeId !== recipeId));
}

export async function createOrGetShareLink(
  recipeId: string,
  ownerId: string,
): Promise<ShareLink | null> {
  if (isConvexConfigured) {
    const link = await convexMutation<ShareLink | null>("shares:createOrGetShareLink", {
      recipeId,
      ownerId,
    });

    return link;
  }

  const allShares = loadShareLinks();
  const existing = allShares.find(
    (entry) => entry.recipeId === recipeId && entry.createdBy === ownerId && !entry.revokedAt,
  );
  if (existing) return existing;

  const recipe = await getRecipeById(recipeId);
  if (!recipe) return null;

  const shareLink: ShareLink = {
    id: nanoid(12),
    recipeId,
    token: nanoid(10),
    publishedVersionId: recipe.activeVersionId,
    createdBy: ownerId,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  };

  saveShareLinks([shareLink, ...allShares]);
  return shareLink;
}

// Returns how many links were revoked, or null if the server refused or failed.
export async function revokeShareLinks(recipeId: string, ownerId: string): Promise<number | null> {
  if (isConvexConfigured) {
    return convexMutation<number>("shares:revokeShareLinks", { recipeId, ownerId });
  }

  const now = new Date().toISOString();
  let count = 0;
  const updated = loadShareLinks().map((link) => {
    if (link.recipeId !== recipeId || link.createdBy !== ownerId || link.revokedAt) return link;
    count += 1;
    return { ...link, revokedAt: now };
  });

  saveShareLinks(updated);
  return count;
}

export async function getRecipeByShareToken(token: string): Promise<Recipe | null> {
  if (token.startsWith("seed-")) {
    const slug = token.replace("seed-", "");
    return seedRecipes.find((recipe) => recipe.slug === slug) ?? null;
  }

  if (isConvexConfigured) {
    const data = await convexQuery<Recipe | null>("shares:getRecipeByShareToken", { token });
    if (data) {
      return data;
    }
  }

  const share = loadShareLinks().find((link) => link.token === token && !link.revokedAt);
  if (!share) return null;

  return getRecipeById(share.recipeId);
}

function cloneVersion(version: RecipeVersion, recipeId: string, versionId: string): RecipeVersion {
  const steps = version.steps.map((step, index) => ({
    ...step,
    id: `${recipeId}-step-${index + 1}`,
    versionId,
    stepOrder: index,
  }));

  return {
    ...version,
    id: versionId,
    recipeId,
    steps,
    versionNumber: 1,
    createdAt: new Date().toISOString(),
  };
}

export async function remixRecipe(source: Recipe, ownerId: string): Promise<Recipe> {
  const recipeId = nanoid(12);
  const slug = `${source.slug}-remix-${recipeId.slice(0, 4)}`;
  const versionId = `${recipeId}-v1`;
  const activeVersion =
    source.versions.find((version) => version.id === source.activeVersionId) ?? source.versions[0];
  const clonedVersion = cloneVersion(activeVersion, recipeId, versionId);

  const remixed: Recipe = {
    ...source,
    id: recipeId,
    ownerId,
    slug,
    title: `${source.title} Remix`,
    isPublic: false,
    activeVersionId: versionId,
    versions: [clonedVersion],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return saveRecipeDraft(remixed, ownerId);
}

export async function remixRecipeFromShareToken(
  token: string,
  ownerId: string,
): Promise<Recipe | null> {
  const source = await getRecipeByShareToken(token);
  if (!source) return null;
  return remixRecipe(source, ownerId);
}
