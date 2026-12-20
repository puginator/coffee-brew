"use client";

import { useState } from "react";
import Link from "next/link";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { useAuthState } from "@/components/auth/useAuthState";
import styles from "@/styles/form.module.css";
import shell from "@/styles/shell.module.css";

export default function ProfilePage() {
  const { user, signOut, isConvexEnabled, isLoading } = useAuthState();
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
          <div className={styles.row}>
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => setMessage("Signed out."));
              }}
            >
              Sign Out
            </button>
            <Link href="/studio">Go to Studio</Link>
          </div>
        </>
      ) : (
        <>
          <p>
            {isConvexEnabled
              ? "Sign in to save, publish, and share your brew cards."
              : "Convex is not configured. Local mode is enabled."}
          </p>
          {isConvexEnabled ? <GoogleSignInButton /> : null}
        </>
      )}
      {message ? <p className={shell.bannerInfo}>{message}</p> : null}
    </section>
  );
}
