"use client";

import Link from "next/link";
import shell from "@/styles/shell.module.css";

export default function AuthCallbackPage() {
  return (
    <section className={shell.panel}>
      <h1>Authentication</h1>
      <p>Magic-link callback is no longer used. Open Profile to sign in on this browser.</p>
      <p>
        <Link href="/profile">Go to Profile</Link>
      </p>
    </section>
  );
}
