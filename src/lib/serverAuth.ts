import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { api } from "../../convex/_generated/api";

// Only functions listed in signIn can mint a session through /auth/signin.
export const auth = setupConvexAuthServer({
  // Setup rejects a missing URL at import. Local-only mode never calls this, so any address will do.
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL || "http://127.0.0.1:3210",
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  signIn: [api.auth.completeSignInWithGoogle],
  cookieOptions: { secure: process.env.NODE_ENV === "production" },
});
