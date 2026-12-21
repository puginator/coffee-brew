"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { useAuthState } from "@/components/auth/useAuthState";
import {
  BREW_LOG_UPDATED_EVENT,
  listBrewLogs,
  noteColor,
  type BrewLogEntry,
} from "@/lib/brewLog";
import { buildSeedRecipes } from "@/lib/data/legacy";
import {
  HOLO_UNLOCK_BREWS,
  getBrewerArchetype,
  getCollectorRank,
  summarizeCardProgress,
} from "@/lib/cards";
import shell from "@/styles/shell.module.css";
import styles from "@/styles/brewlog.module.css";

function topFlavorNote(logs: BrewLogEntry[]): string | null {
  const counts = new Map<string, number>();
  for (const entry of logs) {
    for (const note of entry.notes) {
      counts.set(note, (counts.get(note) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export default function ProfilePage() {
  const { user, signOut, isConvexEnabled, isLoading } = useAuthState();
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [message, setMessage] = useState("");

  const deck = useMemo(() => buildSeedRecipes(), []);

  useEffect(() => {
    if (isLoading) return;
    let ignore = false;

    const refresh = () => {
      void listBrewLogs(Boolean(user))
        .then((entries) => {
          if (!ignore) setLogs(entries);
        })
        .catch(() => {
          if (!ignore) setLogs([]);
        });
    };

    refresh();
    window.addEventListener(BREW_LOG_UPDATED_EVENT, refresh);
    return () => {
      ignore = true;
      window.removeEventListener(BREW_LOG_UPDATED_EVENT, refresh);
    };
  }, [isLoading, user]);

  const cardSummaries = useMemo(
    () =>
      deck.map((recipe, index) => ({
        recipe,
        cardNumber: index + 1,
        archetype: getBrewerArchetype(recipe.brewer),
        progress: summarizeCardProgress(recipe, logs),
      })),
    [deck, logs],
  );

  const stampedCount = cardSummaries.filter((c) => c.progress.brewCount > 0).length;
  const holoCount = cardSummaries.filter((c) => c.progress.isHolo).length;
  const goldCount = cardSummaries.filter((c) => c.progress.tier === "gold-holo").length;
  const rank = getCollectorRank(logs.length, holoCount);
  const topNote = topFlavorNote(logs);

  if (isLoading) {
    return <p>Loading passport...</p>;
  }

  return (
    <section className={styles.passportPage}>
      <div className={styles.passportHeader}>
        <div className={styles.passportIdentity}>
          <span className={styles.passportTier}>{rank.badge}</span>
          <h1 className={shell.pageTitle}>{rank.title}</h1>
          <p className={styles.passportSubtitle}>{rank.nextHint}</p>
        </div>

        <div className={styles.passportAccount}>
          {user ? (
            <>
              <span className={styles.accountEmail}>{user.email}</span>
              <div className={styles.accountActions}>
                <Link className={styles.passportLink} href="/studio">
                  My Studio
                </Link>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => {
                    void signOut().then(() => setMessage("Signed out."));
                  }}
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <>
              <span className={styles.accountEmail}>
                {isConvexEnabled
                  ? "Local Passport · Sign in to sync across devices"
                  : "Local Collector Mode"}
              </span>
              {isConvexEnabled ? <GoogleSignInButton /> : null}
            </>
          )}
        </div>
      </div>

      {message ? <p className={shell.bannerInfo}>{message}</p> : null}

      <div className={styles.stats}>
        <div className={styles.stat}>
          <strong>{logs.length}</strong>
          <span>total brews</span>
        </div>
        <div className={styles.stat}>
          <strong>
            {stampedCount}/{deck.length}
          </strong>
          <span>cards stamped</span>
        </div>
        <div className={styles.stat}>
          <strong>
            {holoCount}/{deck.length}
          </strong>
          <span>holo unlocked{goldCount > 0 ? ` (${goldCount} gold)` : ""}</span>
        </div>
        <div className={styles.stat}>
          <strong style={topNote ? { color: noteColor(topNote) } : undefined}>
            {topNote ?? "—"}
          </strong>
          <span>signature note</span>
        </div>
      </div>

      <article className={shell.panel}>
        <div className={styles.stampBookHead}>
          <div>
            <h2>Series 01 Stamp Book</h2>
            <p className={styles.muted}>
              Brew any brewer {HOLO_UNLOCK_BREWS}× to unlock Holo Foil, or hit a 5★ balanced cup at 3+ brews for Gold Holo.
            </p>
          </div>
          <Link href="/" className={styles.passportLink}>
            Browse Deck →
          </Link>
        </div>

        <div className={styles.stampGrid}>
          {cardSummaries.map(({ recipe, cardNumber, archetype, progress }) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.slug}`}
              className={clsx(
                styles.stampSlot,
                progress.brewCount === 0 && styles.stampSlotEmpty,
                progress.tier === "stamped" && styles.stampSlotStamped,
                progress.tier === "holo" && styles.stampSlotHolo,
                progress.tier === "gold-holo" && styles.stampSlotGold,
              )}
            >
              <div className={styles.stampSlotTop}>
                <span className={styles.stampNum}>
                  #{String(cardNumber).padStart(2, "0")}
                </span>
                <span
                  className={clsx(
                    styles.stampBadge,
                    progress.tier === "holo" && styles.stampBadgeHolo,
                    progress.tier === "gold-holo" && styles.stampBadgeGold,
                  )}
                >
                  {progress.tier === "gold-holo"
                    ? "GOLD ★"
                    : progress.tier === "holo"
                      ? "HOLO ★"
                      : progress.brewCount > 0
                        ? `×${progress.brewCount}`
                        : `0/${HOLO_UNLOCK_BREWS}`}
                </span>
              </div>

              <div
                className={styles.stampArtWrap}
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${archetype.sunInner}, ${archetype.sunMid})`,
                }}
              >
                <Image
                  src={recipe.coverImageUrl}
                  alt={recipe.title}
                  fill
                  sizes="110px"
                  className={styles.stampArtImg}
                />
              </div>

              <div className={styles.stampFoot}>
                <strong>{recipe.title}</strong>
                <span>
                  {progress.bestRating
                    ? `Best ${progress.bestRating}★`
                    : archetype.label}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </article>
    </section>
  );
}
