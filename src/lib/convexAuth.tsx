import { setupConvexAuthNextjs } from "@convex-dev/auth/ssr/nextjs";
import { api } from "../../convex/_generated/api";

// No proxy.ts: Netlify bundles Next's proxy as an edge function, and Convex's Node client
// (createRequire) can't load there. Expired tokens are refreshed by the client via /auth/refresh.
export const { ConvexAuthNextjsServerProvider } = setupConvexAuthNextjs({
  // Setup rejects a missing URL at import. Local-only mode never calls this, so any address will do.
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL || "http://127.0.0.1:3210",
  refreshSession: api.auth.refreshSession,
  isAuthenticated: api.auth.isAuthenticated,
});
