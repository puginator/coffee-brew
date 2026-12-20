import { getAuthUserId } from "@convex-dev/auth/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }) => {
    return await ctx.db.insert("users", {
      email: method.profile.email,
      name: method.profile.name,
    });
  },
});

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    if (user === null) return null;
    return { id: user._id as string, email: user.email ?? null, name: user.name ?? null };
  },
});
