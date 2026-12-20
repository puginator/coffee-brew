export const appConfig = {
  name: "Coffee Brew Lab",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL,
  clerkPublishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
};

export const isConvexConfigured = Boolean(appConfig.convexUrl);
export const isClerkConfigured = Boolean(appConfig.clerkPublishableKey);

export const STORAGE_KEYS = {
  recipes: "coffee-brew.custom-recipes.v1",
  shares: "coffee-brew.share-links.v1",
  userMode: "coffee-brew.user-mode.v1",
} as const;
