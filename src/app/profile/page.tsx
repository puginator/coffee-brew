"use client";

import { useState } from "react";
import Link from "next/link";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { useAuthState } from "@/components/auth/useAuthState";
import styles from "@/styles/form.module.css";
import shell from "@/styles/shell.module.css";

export default function ProfilePage() {
  const { user, signOut, isConvexEnabled, isClerkEnabled, isLoading } = useAuthState();
  const [message, setMessage] = useState("");

  if (isLoading) {
    return <p>Loading profile...</p>;
  }

  return (
    <section className={styles.formSection}>
      <div className={shell.introPanel}>
        <h1 className={shell.pageTitle}>Profile</h1>
        <p className={shell.pageSubtitle}>Manage sign-in, session access, and your creator tools.</p>
      </div>
      {user ? (
        <>
          <p>
            Signed in as <strong>{user.email}</strong>
          </p>
          <p>User ID: {user.id}</p>
          <div className={styles.row}>
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => setMessage("Signed out."));
              }}
            >
              Sign Out
            </button>
            {isClerkEnabled ? <UserButton /> : null}
            <Link href="/studio">Go to Studio</Link>
          </div>
        </>
      ) : (
        <>
          <p>
            {isConvexEnabled && isClerkEnabled
              ? "Sign in with Clerk."
              : isConvexEnabled
              ? "Authentication provider is not configured."
              : "Convex is not configured. Local mode is enabled."}
          </p>
          {isConvexEnabled && isClerkEnabled ? (
            <SignInButton mode="modal">
              <button type="button">Sign In</button>
            </SignInButton>
          ) : null}
        </>
      )}
      {message ? <p className={shell.bannerInfo}>{message}</p> : null}
    </section>
  );
}
