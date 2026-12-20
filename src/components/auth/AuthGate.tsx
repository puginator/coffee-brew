"use client";

import { SignInButton } from "@clerk/nextjs";
import { useAuthState } from "@/components/auth/useAuthState";
import styles from "@/styles/form.module.css";

interface AuthGateProps {
  title: string;
  subtitle?: string;
}

export function AuthGate({ title, subtitle }: AuthGateProps) {
  const { user, isLoading, isConvexEnabled, isClerkEnabled } = useAuthState();

  if (isLoading) {
    return <p className={styles.message}>Loading authentication...</p>;
  }

  if (user) {
    return null;
  }

  if (!isConvexEnabled) {
    return (
      <section className={styles.authCard}>
        <h2>{title}</h2>
        <p>{subtitle}</p>
        <p className={styles.message}>
          Convex is not configured, so the app is running in local author mode.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.authCard}>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      {isClerkEnabled ? (
        <SignInButton mode="modal">
          <button type="button">Sign In</button>
        </SignInButton>
      ) : (
        <p className={styles.message}>Authentication provider is not configured.</p>
      )}
    </section>
  );
}
