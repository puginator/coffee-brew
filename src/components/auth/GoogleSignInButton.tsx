"use client";

import { useOauth, useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { api } from "../../../convex/_generated/api";
import styles from "@/styles/form.module.css";

const flowErrorText: Record<string, string> = {
  ACCESS_DENIED: "Google sign-in was cancelled.",
  EXPIRED: "That sign-in took too long. Try again.",
  INVALID_FLOW: "Sign-in couldn't be completed. Try again.",
  OTHER_ERROR: "Sign-in failed. Try again.",
};

export function GoogleSignInButton() {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();

  return (
    <>
      <button type="button" onClick={() => void signIn()}>
        Sign in with Google
      </button>
      {flowError ? <p className={styles.message}>{flowErrorText[flowError.error]}</p> : null}
    </>
  );
}
