import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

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

function toIsoNow(): string {
  return new Date().toISOString();
}

function byUpdatedDesc<T extends { updatedAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

// Convex Auth's identity subject is "userId|sessionId"; ownership must use the stable user id.
async function getSubject(ctx: Parameters<typeof getAuthUserId>[0]): Promise<string | null> {
  return (await getAuthUserId(ctx)) as string | null;
}

export const listPublicRecipes = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("recipes")
      .withIndex("by_public_updated", (q) => q.eq("isPublic", true))
      .collect();

    return byUpdatedDesc(docs).map((doc) => doc.recipe);
  },
});

export const listRecipesByOwner = query({
  args: {
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      return [];
    }

    const docs = await ctx.db
      .query("recipes")
      .withIndex("by_owner_updated", (q) => q.eq("ownerId", args.ownerId))
      .collect();

    return byUpdatedDesc(docs).map((doc) => doc.recipe);
  },
});

export const getRecipeById = query({
  args: {
    id: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    const doc = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", args.id))
      .unique();

    if (!doc) {
      return null;
    }

    if (doc.recipe.isPublic || (subject && doc.ownerId === subject)) {
      return doc.recipe;
    }

    return null;
  },
});

export const getRecipeBySlug = query({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    const doc = await ctx.db
      .query("recipes")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!doc) {
      return null;
    }

    if (doc.recipe.isPublic || (subject && doc.ownerId === subject)) {
      return doc.recipe;
    }

    return null;
  },
});

export const saveRecipeDraft = mutation({
  args: {
    recipe: v.any(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      throw new ConvexError("You're signed out. Sign in again to save.");
    }

    const incoming = args.recipe as RecipeLike;

    const existing = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", incoming.id))
      .unique();

    if (existing && existing.ownerId !== subject) {
      throw new ConvexError("You can only edit your own recipes.");
    }

    const slugOwner = await ctx.db
      .query("recipes")
      .withIndex("by_slug", (q) => q.eq("slug", incoming.slug))
      .first();
    if (slugOwner && slugOwner.recipeId !== incoming.id) {
      throw new ConvexError(`The slug "${incoming.slug}" is already taken. Choose a different one.`);
    }

    const now = toIsoNow();
    const recipe: RecipeLike = {
      ...incoming,
      ownerId: subject,
      // Visibility only changes through publishRecipe.
      isPublic: existing?.isPublic ?? false,
      createdAt: existing?.recipe.createdAt ?? incoming.createdAt ?? now,
      updatedAt: now,
    };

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
    } else {
      await ctx.db.insert("recipes", payload);
    }

    return recipe;
  },
});

export const publishRecipe = mutation({
  args: {
    recipeId: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      return null;
    }

    const existing = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", args.recipeId))
      .unique();

    if (!existing || existing.ownerId !== subject) {
      return null;
    }

    const recipe = {
      ...existing.recipe,
      ownerId: subject,
      isPublic: true,
      updatedAt: toIsoNow(),
    };

    await ctx.db.patch(existing._id, {
      recipe,
      ownerId: subject,
      slug: recipe.slug,
      isPublic: true,
      updatedAt: recipe.updatedAt,
    });

    return recipe;
  },
});

// Takes a recipe out of the public library. Share links keep working until revoked.
export const unpublishRecipe = mutation({
  args: {
    recipeId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    const existing = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", args.recipeId))
      .unique();
    if (!subject || !existing || existing.ownerId !== subject) {
      throw new ConvexError("You can only unpublish your own recipes.");
    }

    const recipe = { ...existing.recipe, isPublic: false, updatedAt: toIsoNow() };
    await ctx.db.patch(existing._id, {
      recipe,
      isPublic: false,
      updatedAt: recipe.updatedAt,
    });
    return recipe;
  },
});

// Deletes a recipe and its share links. Logged brews keep their own copy of the details.
export const deleteRecipe = mutation({
  args: {
    recipeId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    const existing = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", args.recipeId))
      .unique();
    if (!subject || !existing || existing.ownerId !== subject) {
      throw new ConvexError("You can only delete your own recipes.");
    }

    const links = await ctx.db
      .query("shareLinks")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
      .collect();
    for (const link of links) {
      await ctx.db.delete(link._id);
    }
    await ctx.db.delete(existing._id);
    return null;
  },
});
