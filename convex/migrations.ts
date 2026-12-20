import { mutationGeneric as mutation } from "convex/server";
import { v } from "convex/values";

interface RecipeLike {
  id: string;
  ownerId: string | null;
  slug: string;
  title: string;
  brewer: string;
  description: string;
  quote: string;
  coverImageUrl: string;
  isPublic: boolean;
  difficulty: "Easy" | "Medium" | "Advanced";
  brewTimeMin: number;
  activeVersionId: string;
  versions: unknown[];
  createdAt: string;
  updatedAt: string;
}

interface ShareLike {
  id: string;
  recipeId: string;
  token: string;
  publishedVersionId: string;
  createdBy: string;
  revokedAt: string | null;
  createdAt: string;
}

function assertMigrationSecret(inputSecret: string): void {
  const envSecret = process.env.MIGRATION_SECRET;
  if (!envSecret || inputSecret !== envSecret) {
    throw new Error("Invalid migration secret.");
  }
}

export const upsertRecipeFromSupabase = mutation({
  args: {
    migrationSecret: v.string(),
    recipe: v.any(),
  },
  handler: async (ctx, args) => {
    assertMigrationSecret(args.migrationSecret);

    const recipe = args.recipe as RecipeLike;

    const existing = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", recipe.id))
      .unique();

    const payload = {
      recipeId: recipe.id,
      ownerId: recipe.ownerId,
      slug: recipe.slug,
      isPublic: recipe.isPublic,
      updatedAt: recipe.updatedAt,
      recipe,
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return { action: "updated", recipeId: recipe.id };
    }

    await ctx.db.insert("recipes", payload);
    return { action: "inserted", recipeId: recipe.id };
  },
});

export const upsertShareLinkFromSupabase = mutation({
  args: {
    migrationSecret: v.string(),
    shareLink: v.object({
      id: v.string(),
      recipeId: v.string(),
      token: v.string(),
      publishedVersionId: v.string(),
      createdBy: v.string(),
      revokedAt: v.union(v.string(), v.null()),
      createdAt: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    assertMigrationSecret(args.migrationSecret);

    const share = args.shareLink as ShareLike;

    const existing = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", share.token))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, share);
      return { action: "updated", token: share.token };
    }

    await ctx.db.insert("shareLinks", share);
    return { action: "inserted", token: share.token };
  },
});
