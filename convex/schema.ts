import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const recipeStepValidator = v.object({
  id: v.string(),
  versionId: v.string(),
  stepOrder: v.number(),
  type: v.union(
    v.literal("prep"),
    v.literal("pour"),
    v.literal("wait"),
    v.literal("stir"),
    v.literal("press"),
    v.literal("serve"),
  ),
  instruction: v.string(),
  targetWaterGrams: v.optional(v.union(v.number(), v.null())),
  durationSec: v.optional(v.union(v.number(), v.null())),
  windowStartSec: v.optional(v.union(v.number(), v.null())),
  windowEndSec: v.optional(v.union(v.number(), v.null())),
  tips: v.optional(v.union(v.string(), v.null())),
});

const recipeVersionValidator = v.object({
  id: v.string(),
  recipeId: v.string(),
  versionNumber: v.number(),
  baseWaterGrams: v.number(),
  baseDoseGrams: v.number(),
  targetTempC: v.number(),
  grindLabel: v.string(),
  notes: v.string(),
  equipment: v.array(v.string()),
  steps: v.array(recipeStepValidator),
  createdAt: v.string(),
});

const recipeValidator = v.object({
  id: v.string(),
  ownerId: v.union(v.string(), v.null()),
  slug: v.string(),
  title: v.string(),
  brewer: v.string(),
  description: v.string(),
  quote: v.string(),
  coverImageUrl: v.string(),
  isPublic: v.boolean(),
  difficulty: v.union(v.literal("Easy"), v.literal("Medium"), v.literal("Advanced")),
  brewTimeMin: v.number(),
  activeVersionId: v.string(),
  versions: v.array(recipeVersionValidator),
  createdAt: v.string(),
  updatedAt: v.string(),
});

export default defineSchema({
  users: defineTable({
    email: v.optional(v.string()),
    name: v.optional(v.string()),
  }),

  recipes: defineTable({
    recipeId: v.string(),
    ownerId: v.union(v.string(), v.null()),
    slug: v.string(),
    isPublic: v.boolean(),
    updatedAt: v.string(),
    recipe: recipeValidator,
    coverImageStorageId: v.optional(v.id("_storage")),
  })
    .index("by_recipe_id", ["recipeId"])
    .index("by_slug", ["slug"])
    .index("by_owner_updated", ["ownerId", "updatedAt"])
    .index("by_public_updated", ["isPublic", "updatedAt"]),

  shareLinks: defineTable({
    id: v.string(),
    recipeId: v.string(),
    token: v.string(),
    publishedVersionId: v.string(),
    createdBy: v.string(),
    revokedAt: v.union(v.string(), v.null()),
    createdAt: v.string(),
  })
    .index("by_token", ["token"])
    .index("by_recipe_owner_revoked", ["recipeId", "createdBy", "revokedAt"])
    .index("by_recipe", ["recipeId"])
    .index("by_owner_created", ["createdBy", "createdAt"]),

  brewLogs: defineTable({
    ownerId: v.string(),
    recipeId: v.string(),
    recipeSlug: v.string(),
    recipeTitle: v.string(),
    brewer: v.string(),
    coverImageUrl: v.string(),
    waterGrams: v.number(),
    doseGrams: v.number(),
    rating: v.number(),
    taste: v.number(),
    notes: v.array(v.string()),
    comment: v.string(),
    originId: v.optional(v.string()),
    processId: v.optional(v.string()),
    varietalId: v.optional(v.string()),
    brewedAt: v.string(),
    // Set on brews uploaded from a device's local log, so a retry can't add them twice.
    clientId: v.optional(v.string()),
  })
    .index("by_owner_brewed", ["ownerId", "brewedAt"])
    .index("by_owner_client", ["ownerId", "clientId"]),
});
