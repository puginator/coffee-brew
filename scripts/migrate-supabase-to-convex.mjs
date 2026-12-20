import process from "node:process";
import { ConvexHttpClient } from "convex/browser";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function parseJsonEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in env var: ${name}`);
  }
}

function asBoolean(value) {
  return value === "1" || value === "true" || value === "TRUE";
}

function normalizeBaseUrl(url) {
  return url.replace(/\/$/, "");
}

function coerceDifficulty(value) {
  if (value === "Easy" || value === "Medium" || value === "Advanced") {
    return value;
  }
  return "Medium";
}

async function fetchAllRows({ supabaseUrl, serviceKey, table, orderBy }) {
  const all = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const query = new URLSearchParams({ select: "*" });
    if (orderBy) {
      query.set("order", `${orderBy}.asc`);
    }

    const url = `${supabaseUrl}/rest/v1/${table}?${query.toString()}`;
    const response = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Range: `${from}-${to}`,
        "Range-Unit": "items",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Supabase fetch failed for ${table}: ${response.status} ${text}`);
    }

    const batch = await response.json();
    if (!Array.isArray(batch)) {
      throw new Error(`Unexpected response while fetching ${table}.`);
    }

    all.push(...batch);

    if (batch.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return all;
}

function createOwnerResolvers({ ownerIdMap, forcePublicForUnmappedOwners }) {
  function resolveRecipeOwner(ownerId) {
    if (!ownerId) return null;
    if (ownerIdMap[ownerId]) return ownerIdMap[ownerId];
    return null;
  }

  function resolveShareCreator(createdBy) {
    if (!createdBy) return "legacy-import";
    return ownerIdMap[createdBy] ?? `legacy-${createdBy}`;
  }

  function adjustPublicFlag(recipeOwnerId, isPublic) {
    if (recipeOwnerId || isPublic) {
      return isPublic;
    }

    if (forcePublicForUnmappedOwners) {
      return true;
    }

    return false;
  }

  return {
    resolveRecipeOwner,
    resolveShareCreator,
    adjustPublicFlag,
  };
}

function mapRecipes({ recipes, versions, steps, ownerResolvers }) {
  const stepsByVersion = new Map();
  for (const step of steps) {
    const list = stepsByVersion.get(step.version_id) ?? [];
    list.push(step);
    stepsByVersion.set(step.version_id, list);
  }

  const versionsByRecipe = new Map();
  for (const version of versions) {
    const list = versionsByRecipe.get(version.recipe_id) ?? [];
    list.push(version);
    versionsByRecipe.set(version.recipe_id, list);
  }

  const mapped = [];

  for (const recipe of recipes) {
    const ownerId = ownerResolvers.resolveRecipeOwner(recipe.owner_id);
    const isPublic = ownerResolvers.adjustPublicFlag(ownerId, Boolean(recipe.is_public));

    const recipeVersions = (versionsByRecipe.get(recipe.id) ?? [])
      .sort((a, b) => b.version_number - a.version_number)
      .map((version) => {
        const versionSteps = (stepsByVersion.get(version.id) ?? [])
          .sort((a, b) => a.step_order - b.step_order)
          .map((step) => ({
            id: step.id,
            versionId: step.version_id,
            stepOrder: step.step_order,
            type: step.type,
            instruction: step.instruction,
            targetWaterGrams:
              step.target_water_grams === null ? null : Number(step.target_water_grams),
            durationSec: step.duration_sec,
            windowStartSec: step.window_start_sec,
            windowEndSec: step.window_end_sec,
            tips: step.tips,
          }));

        return {
          id: version.id,
          recipeId: version.recipe_id,
          versionNumber: version.version_number,
          baseWaterGrams: Number(version.base_water_grams),
          baseDoseGrams: Number(version.base_dose_grams),
          targetTempC: version.target_temp_c,
          grindLabel: version.grind_label,
          notes: version.notes ?? "",
          equipment: version.equipment ?? [],
          steps: versionSteps,
          createdAt: version.created_at,
        };
      });

    if (recipeVersions.length === 0) {
      continue;
    }

    const activeVersionId = recipe.active_version_id ?? recipeVersions[0].id;

    mapped.push({
      id: recipe.id,
      ownerId,
      slug: recipe.slug,
      title: recipe.title,
      brewer: recipe.brewer,
      description: recipe.description,
      quote: recipe.quote,
      coverImageUrl: recipe.cover_image_url,
      isPublic,
      difficulty: coerceDifficulty(recipe.difficulty),
      brewTimeMin: recipe.brew_time_min,
      activeVersionId,
      versions: recipeVersions,
      createdAt: recipe.created_at,
      updatedAt: recipe.updated_at,
    });
  }

  return mapped;
}

function mapShares({ shares, ownerResolvers }) {
  return shares.map((share) => ({
    id: share.id,
    recipeId: share.recipe_id,
    token: share.token,
    publishedVersionId: share.published_version_id,
    createdBy: ownerResolvers.resolveShareCreator(share.created_by),
    revokedAt: share.revoked_at,
    createdAt: share.created_at,
  }));
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");

  const supabaseUrl = normalizeBaseUrl(requireEnv("SUPABASE_URL"));
  const serviceKey = requireEnv("SUPABASE_SECRET_KEY");
  const convexUrl = requireEnv("NEXT_PUBLIC_CONVEX_URL");
  const migrationSecret = requireEnv("MIGRATION_SECRET");

  const ownerIdMap = parseJsonEnv("SUPABASE_TO_CLERK_MAP", {});
  const forcePublicForUnmappedOwners = asBoolean(
    process.env.MIGRATION_FORCE_PUBLIC_FOR_UNMAPPED_OWNERS ?? "false",
  );

  const ownerResolvers = createOwnerResolvers({
    ownerIdMap,
    forcePublicForUnmappedOwners,
  });

  console.log("Fetching data from Supabase...");
  const [recipeRows, versionRows, stepRows, shareRows] = await Promise.all([
    fetchAllRows({ supabaseUrl, serviceKey, table: "recipes", orderBy: "updated_at" }),
    fetchAllRows({ supabaseUrl, serviceKey, table: "recipe_versions", orderBy: "created_at" }),
    fetchAllRows({ supabaseUrl, serviceKey, table: "recipe_steps", orderBy: "created_at" }),
    fetchAllRows({ supabaseUrl, serviceKey, table: "share_links", orderBy: "created_at" }),
  ]);

  const recipes = mapRecipes({
    recipes: recipeRows,
    versions: versionRows,
    steps: stepRows,
    ownerResolvers,
  });

  const shares = mapShares({
    shares: shareRows,
    ownerResolvers,
  });

  console.log(`Prepared ${recipes.length} recipes and ${shares.length} share links.`);

  if (isDryRun) {
    console.log("Dry run complete. No data written to Convex.");
    return;
  }

  const convex = new ConvexHttpClient(convexUrl);

  let recipeInserted = 0;
  let recipeUpdated = 0;

  for (const recipe of recipes) {
    const result = await convex.mutation("migrations:upsertRecipeFromSupabase", {
      migrationSecret,
      recipe,
    });

    if (result?.action === "inserted") {
      recipeInserted += 1;
    } else {
      recipeUpdated += 1;
    }
  }

  let shareInserted = 0;
  let shareUpdated = 0;

  for (const shareLink of shares) {
    const result = await convex.mutation("migrations:upsertShareLinkFromSupabase", {
      migrationSecret,
      shareLink,
    });

    if (result?.action === "inserted") {
      shareInserted += 1;
    } else {
      shareUpdated += 1;
    }
  }

  console.log(`Migration complete.`);
  console.log(`Recipes inserted: ${recipeInserted}`);
  console.log(`Recipes updated: ${recipeUpdated}`);
  console.log(`Share links inserted: ${shareInserted}`);
  console.log(`Share links updated: ${shareUpdated}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
