import { setupConvexAuthNextjs } from "@convex-dev/auth/ssr/nextjs";
import { api } from "../../convex/_generated/api";

// No proxy.ts: Netlify bundles Next's proxy as an edge function, and Convex's Node client
// (createRequire) can't load there. Expired tokens are refreshed by the client via /auth/refresh.
export const { ConvexAuthNextjsServerProvider } = setupConvexAuthNextjs({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL!,
  refreshSession: api.auth.refreshSession,
  isAuthenticated: api.auth.isAuthenticated,
});
