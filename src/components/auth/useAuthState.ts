"use client";

import { useEffect, useMemo } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { isClerkConfigured, isConvexConfigured } from "@/lib/config";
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
  isClerkEnabled: boolean;
  signOut: () => Promise<void>;
}

const localUser: UserProfile = {
  id: "local-brewer",
  email: "local@coffeebrew.dev",
};

function useLocalAuthState(): AuthState {
  return {
    user: localUser,
    session: { userId: localUser.id, email: localUser.email },
    isLoading: false,
    isConvexEnabled: isConvexConfigured,
    isClerkEnabled: false,
    signOut: async () => {},
  };
}

function useClerkAuthState(): AuthState {
  const { isLoaded, isSignedIn, userId, getToken, signOut } = useAuth();
  const { user, isLoaded: isUserLoaded } = useUser();

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!isSignedIn) {
      setConvexTokenProvider(null);
      return;
    }

    setConvexTokenProvider(() => getToken({ template: "convex" }));

    return () => {
      setConvexTokenProvider(null);
    };
  }, [getToken, isLoaded, isSignedIn]);

  const value = useMemo<AuthState>(() => {
    const ready = isLoaded && isUserLoaded;

    if (!ready || !isSignedIn || !userId) {
      return {
        user: null,
        session: null,
        isLoading: !ready,
        isConvexEnabled: isConvexConfigured,
        isClerkEnabled: true,
        signOut: async () => {
          await signOut();
        },
      };
    }

    const email = user?.primaryEmailAddress?.emailAddress ?? "unknown@coffee.dev";

    return {
      user: {
        id: userId,
        email,
      },
      session: {
        userId,
        email,
      },
      isLoading: false,
      isConvexEnabled: isConvexConfigured,
      isClerkEnabled: true,
      signOut: async () => {
        await signOut();
      },
    };
  }, [isLoaded, isSignedIn, isUserLoaded, signOut, user, userId]);

  return value;
}

const useAuthStateImpl = isClerkConfigured ? useClerkAuthState : useLocalAuthState;

export function useAuthState(): AuthState {
  return useAuthStateImpl();
}
