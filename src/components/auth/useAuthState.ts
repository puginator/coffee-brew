"use client";

import { useEffect, useMemo } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { api } from "../../../convex/_generated/api";
import { isConvexConfigured } from "@/lib/config";
import { setConvexTokenProvider } from "@/lib/convex/client";
import type { UserProfile } from "@/lib/types";

interface SessionState {
  userId: string;
  email: string;
}

interface AuthState {
  user: UserProfile | null;
  session: SessionState | null;
  isLoading: boolean;
  isConvexEnabled: boolean;
  signOut: () => Promise<void>;
}

const localUser: UserProfile = {
  id: "local-brewer",
  email: "local@coffeebrew.dev",
};

// No Convex URL: a single local author, data kept in localStorage.
function useLocalAuthState(): AuthState {
  return {
    user: localUser,
    session: { userId: localUser.id, email: localUser.email },
    isLoading: false,
    isConvexEnabled: false,
    signOut: async () => {},
  };
}

function useConvexAuthState(): AuthState {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const token = useAuthToken();
  const viewer = useQuery(api.users.viewer, isAuthenticated ? {} : "skip");
  const { signOut } = useAuthActions();

  // The repository uses a ConvexHttpClient; hand it the current access token.
  useEffect(() => {
    setConvexTokenProvider(token ? async () => token : null);
  }, [token]);

  return useMemo<AuthState>(() => {
    if (!isAuthenticated || !viewer) {
      return {
        user: null,
        session: null,
        isLoading: isLoading || (isAuthenticated && viewer === undefined),
        isConvexEnabled: true,
        signOut,
      };
    }

    const email = viewer.email ?? viewer.name ?? "Google account";
    return {
      user: { id: viewer.id, email },
      session: { userId: viewer.id, email },
      isLoading: false,
      isConvexEnabled: true,
      signOut,
    };
  }, [isAuthenticated, isLoading, signOut, viewer]);
}

const useAuthStateImpl = isConvexConfigured ? useConvexAuthState : useLocalAuthState;

export function useAuthState(): AuthState {
  return useAuthStateImpl();
}
