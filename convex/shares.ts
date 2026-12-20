import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";

interface AuthLike {
  auth: {
    getUserIdentity: () => Promise<{ subject: string } | null>;
  };
}

function toIsoNow(): string {
  return new Date().toISOString();
}

function randomString(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function randomId(prefix: string): string {
  return `${prefix}-${randomString(12)}`;
}

async function getSubject(ctx: AuthLike): Promise<string | null> {
  const identity = await ctx.auth.getUserIdentity();
  return identity?.subject ?? null;
}

export const createOrGetShareLink = mutation({
  args: {
    recipeId: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      return null;
    }

    const recipeDoc = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", args.recipeId))
      .unique();

    if (!recipeDoc || recipeDoc.ownerId !== subject) {
      return null;
    }

    const recipeShares = await ctx.db
      .query("shareLinks")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
      .collect();

    const activeShares = recipeShares.filter(
      (share) => share.createdBy === args.ownerId && share.revokedAt === null,
    );

    if (activeShares.length > 0) {
      const latest = [...activeShares].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      return latest;
    }

    let token: string | null = null;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = randomString(10);
      const existing = await ctx.db
        .query("shareLinks")
        .withIndex("by_token", (q) => q.eq("token", candidate))
        .unique();

      if (!existing) {
        token = candidate;
        break;
      }
    }

    if (!token) {
      throw new Error("Could not generate a unique share token.");
    }

    const shareLink = {
      id: randomId("share"),
      recipeId: args.recipeId,
      token,
      publishedVersionId: recipeDoc.recipe.activeVersionId,
      createdBy: subject,
      revokedAt: null,
      createdAt: toIsoNow(),
    };

    await ctx.db.insert("shareLinks", shareLink);
    return shareLink;
  },
});

export const revokeShareLink = mutation({
  args: {
    token: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      return false;
    }

    const existing = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!existing || existing.createdBy !== subject || existing.revokedAt) {
      return false;
    }

    await ctx.db.patch(existing._id, { revokedAt: toIsoNow() });
    return true;
  },
});

export const getRecipeByShareToken = query({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const share = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (!share || share.revokedAt) {
      return null;
    }

    const recipeDoc = await ctx.db
      .query("recipes")
      .withIndex("by_recipe_id", (q) => q.eq("recipeId", share.recipeId))
      .unique();

    return recipeDoc?.recipe ?? null;
  },
});
