import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

function toIsoNow(): string {
  return new Date().toISOString();
}

function randomString(length: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  // 252 is the largest multiple of 36 below 256: rejecting bytes above it avoids modulo bias.
  let out = "";
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < 252 && out.length < length) out += chars[byte % 36];
    }
  }
  return out;
}

function randomId(prefix: string): string {
  return `${prefix}-${randomString(12)}`;
}

// Convex Auth's identity subject is "userId|sessionId"; ownership must use the stable user id.
async function getSubject(ctx: Parameters<typeof getAuthUserId>[0]): Promise<string | null> {
  return (await getAuthUserId(ctx)) as string | null;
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
      const candidate = randomString(24); // ~124 bits: share tokens are capability URLs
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

// Revokes every active link the owner has for a recipe; returns how many were revoked.
export const revokeShareLinks = mutation({
  args: {
    recipeId: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const subject = await getSubject(ctx);
    if (!subject || subject !== args.ownerId) {
      return null;
    }

    const active = (
      await ctx.db
        .query("shareLinks")
        .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
        .collect()
    ).filter((link) => link.createdBy === subject && link.revokedAt === null);

    const now = toIsoNow();
    for (const link of active) {
      await ctx.db.patch(link._id, { revokedAt: now });
    }
    return active.length;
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
