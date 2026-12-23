import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";

const entryFields = {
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
  clientId: v.optional(v.string()),
};

export const addBrewLog = mutation({
  args: entryFields,
  handler: async (ctx, args) => {
    const ownerId = await getAuthUserId(ctx);
    if (!ownerId)
      throw new ConvexError("You're signed out. Sign in again to save.");
    if (!Number.isInteger(args.rating) || args.rating < 1 || args.rating > 5) {
      throw new ConvexError("Pick a rating from 1 to 5 stars.");
    }
    const clientId = args.clientId?.slice(0, 40);
    if (clientId) {
      const existing = await ctx.db
        .query("brewLogs")
        .withIndex("by_owner_client", (q) =>
          q.eq("ownerId", ownerId).eq("clientId", clientId),
        )
        .first();
      if (existing) return existing._id as string;
    }
    const id = await ctx.db.insert("brewLogs", {
      recipeId: args.recipeId,
      recipeSlug: args.recipeSlug,
      recipeTitle: args.recipeTitle,
      brewer: args.brewer,
      coverImageUrl: args.coverImageUrl,
      waterGrams: args.waterGrams,
      doseGrams: args.doseGrams,
      rating: args.rating,
      ownerId,
      taste: Math.max(-1, Math.min(1, args.taste)),
      notes: args.notes.slice(0, 12).map((note) => note.slice(0, 40)),
      comment: args.comment.slice(0, 500),
      brewedAt: args.brewedAt,
      ...(args.originId ? { originId: args.originId.slice(0, 40) } : {}),
      ...(args.processId ? { processId: args.processId.slice(0, 40) } : {}),
      ...(args.varietalId ? { varietalId: args.varietalId.slice(0, 40) } : {}),
      ...(clientId ? { clientId } : {}),
    });
    return id as string;
  },
});

export const listMyBrewLogs = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await getAuthUserId(ctx);
    if (!ownerId) return [];
    // Card tiers count every brew, so this can't be a small page.
    // ponytail: newest 5000 (13 years at one a day); keep running totals if anyone gets there.
    const docs = await ctx.db
      .query("brewLogs")
      .withIndex("by_owner_brewed", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(5000);
    return docs.map((doc) => ({
      id: doc._id as string,
      recipeId: doc.recipeId,
      recipeSlug: doc.recipeSlug,
      recipeTitle: doc.recipeTitle,
      brewer: doc.brewer,
      coverImageUrl: doc.coverImageUrl,
      waterGrams: doc.waterGrams,
      doseGrams: doc.doseGrams,
      rating: doc.rating,
      taste: doc.taste,
      notes: doc.notes,
      comment: doc.comment,
      originId: doc.originId,
      processId: doc.processId,
      varietalId: doc.varietalId,
      brewedAt: doc.brewedAt,
    }));
  },
});

export const deleteBrewLog = mutation({
  args: { id: v.id("brewLogs") },
  handler: async (ctx, args) => {
    const ownerId = await getAuthUserId(ctx);
    const doc = await ctx.db.get(args.id);
    if (!ownerId || !doc || doc.ownerId !== ownerId) return false;
    await ctx.db.delete(args.id);
    return true;
  },
});
