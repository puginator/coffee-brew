"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, animate, motion } from "framer-motion";
import { useAuthState } from "@/components/auth/useAuthState";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import {
  OTHER_BREWER,
  deleteBrewLog,
  listBrewLogs,
  noteChipStyle,
  noteTextColor,
  tasteLabel,
  type BrewLogEntry,
} from "@/lib/brewLog";
import { summarizeCardProgress } from "@/lib/cards";
import {
  getOriginCard,
  getProcessCard,
  getVarietalCard,
} from "@/lib/collectibles";
import { errorMessage } from "@/lib/errors";
import shell from "@/styles/shell.module.css";
import styles from "@/styles/brewlog.module.css";

function CountUp({
  value,
  decimals = 0,
}: {
  value: number;
  decimals?: number;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: setShown,
    });
    return () => controls.stop();
  }, [value]);
  return <>{shown.toFixed(decimals)}</>;
}

function mostCommon(values: string[]): string | null {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  if (days < 1 && new Date().getDate() === date.getDate())
    return `Today ${time}`;
  if (days < 2) return `Yesterday ${time}`;
  if (days < 7) return date.toLocaleDateString([], { weekday: "long" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

const PAGE_SIZE = 50;

export default function BrewLogPage() {
  const { user, isLoading, isConvexEnabled } = useAuthState();
  const signedIn = Boolean(user);
  const [entries, setEntries] = useState<BrewLogEntry[] | null>(null);
  const [message, setMessage] = useState("");
  const [brewerFilter, setBrewerFilter] = useState<string>("all");
  const [fiveStarOnly, setFiveStarOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (isLoading) return;
    let active = true;
    void listBrewLogs(signedIn).then((list) => active && setEntries(list));
    return () => {
      active = false;
    };
  }, [isLoading, signedIn]);

  async function remove(entry: BrewLogEntry) {
    if (!window.confirm(`Delete this ${entry.recipeTitle} brew from your log?`))
      return;
    try {
      await deleteBrewLog(entry.id, signedIn);
      setEntries(
        (current) => current?.filter((item) => item.id !== entry.id) ?? null,
      );
    } catch (error) {
      setMessage(`Not deleted: ${errorMessage(error)}`);
    }
  }

  const list = useMemo(() => entries ?? [], [entries]);
  const average = list.length
    ? list.reduce((sum, entry) => sum + entry.rating, 0) / list.length
    : 0;
  const favorite = mostCommon(
    list
      .filter((entry) => entry.rating >= 4 && entry.brewer !== OTHER_BREWER)
      .map((entry) => entry.brewer),
  );
  const topNote = mostCommon(list.flatMap((entry) => entry.notes));

  const brewers = useMemo(
    () => Array.from(new Set(list.map((entry) => entry.brewer))).sort(),
    [list],
  );

  const filteredList = useMemo(
    () =>
      list.filter((entry) => {
        if (brewerFilter !== "all" && entry.brewer !== brewerFilter) {
          return false;
        }
        if (fiveStarOnly && entry.rating < 5) {
          return false;
        }
        return true;
      }),
    [brewerFilter, fiveStarOnly, list],
  );

  return (
    <MotionConfig reducedMotion="user">
      <section>
        <div className={shell.introPanel}>
          <h1 className={shell.pageTitle}>Brew Log</h1>
          <p className={shell.pageSubtitle}>
            Every cup you rate after a guided brew lands here—powering brewer Holo unlocks and Origin &amp; Process collectible stamps.
          </p>
          <div className={shell.chipRow}>
            <Link href="/collection" className={shell.chip}>
              Open Collection →
            </Link>
            <Link href="/profile" className={shell.chip}>
              Collector Passport →
            </Link>
          </div>
        </div>

        {!signedIn && isConvexEnabled && !isLoading ? (
          <div className={styles.signInNudge}>
            <p>
              This log lives on this device. Sign in to keep it with your
              account.
            </p>
            <GoogleSignInButton />
          </div>
        ) : null}

        {message ? <p className={shell.bannerInfo}>{message}</p> : null}

        {entries === null ? (
          <p className={styles.muted}>Loading your brews…</p>
        ) : list.length === 0 ? (
          <motion.div
            className={styles.empty}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.span
              className={styles.emptyCup}
              animate={{ rotate: [0, -8, 8, 0] }}
              transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 1.2 }}
              aria-hidden
            >
              ☕
            </motion.span>
            <p>
              No brews logged yet. Finish a guided brew and rate it to stamp
              brewer cards—or open Collection to quick-stamp an Origin or Process
              cup.
            </p>
            <div className={styles.savedActionsRow}>
              <Link href="/" className={styles.primaryButton}>
                Pick a brew
              </Link>
              <Link href="/collection" className={styles.ghostButton}>
                Browse Collection
              </Link>
            </div>
          </motion.div>
        ) : (
          <>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <strong>
                  <CountUp value={list.length} />
                </strong>
                <span>brews</span>
              </div>
              <div className={styles.stat}>
                <strong>
                  <CountUp value={average} decimals={1} />★
                </strong>
                <span>average</span>
              </div>
              <div className={styles.stat}>
                <strong>{favorite ?? "—"}</strong>
                <span>favorite brewer</span>
              </div>
              <div className={styles.stat}>
                <strong
                  style={topNote ? { color: noteTextColor(topNote) } : undefined}
                >
                  {topNote ?? "—"}
                </strong>
                <span>top flavor</span>
              </div>
            </div>

            <div className={styles.logFilters} aria-label="Filter brew log">
              <button
                type="button"
                className={styles.logFilterChip}
                data-active={brewerFilter === "all"}
                onClick={() => setBrewerFilter("all")}
              >
                All ({list.length})
              </button>
              {brewers.map((brewer) => (
                <button
                  key={brewer}
                  type="button"
                  className={styles.logFilterChip}
                  data-active={brewerFilter === brewer}
                  onClick={() => setBrewerFilter(brewer)}
                >
                  {brewer}
                </button>
              ))}
              <button
                type="button"
                className={styles.logFilterChip}
                data-active={fiveStarOnly}
                onClick={() => setFiveStarOnly((prev) => !prev)}
              >
                5★ Only
              </button>
            </div>

            {filteredList.length === 0 ? (
              <p className={styles.muted}>No brews match that filter.</p>
            ) : null}

            <ul className={styles.logList}>
              <AnimatePresence initial>
                {filteredList.slice(0, visibleCount).map((entry, index) => {
                  const cardProgress = summarizeCardProgress(
                    { id: entry.recipeId, slug: entry.recipeSlug },
                    list,
                  );

                  return (
                    <motion.li
                      key={entry.id}
                      layout
                      className={styles.logItem}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{
                        opacity: 0,
                        x: -60,
                        transition: { duration: 0.25 },
                      }}
                      transition={{
                        delay: Math.min(index, 12) * 0.04,
                        type: "spring",
                        stiffness: 220,
                        damping: 24,
                      }}
                      whileHover={{ y: -3 }}
                    >
                      <Image
                        src={entry.coverImageUrl}
                        alt=""
                        width={48}
                        height={60}
                        className={styles.logImage}
                        style={{ width: "auto" }}
                      />
                      <div className={styles.logBody}>
                        <div className={styles.logTop}>
                          <div className={styles.logTitleGroup}>
                            {entry.recipeSlug ? (
                              <Link
                                href={`/recipes/${entry.recipeSlug}`}
                                className={styles.logTitle}
                              >
                                {entry.recipeTitle}
                              </Link>
                            ) : (
                              <span className={styles.logTitle}>
                                {entry.recipeTitle}
                              </span>
                            )}
                            {entry.recipeSlug && cardProgress.isHolo ? (
                              <span className={styles.logHoloTag}>
                                {cardProgress.tier === "gold-holo"
                                  ? "GOLD ★"
                                  : "HOLO ★"}
                              </span>
                            ) : null}
                          </div>
                          <span
                            className={styles.logStars}
                            aria-label={`${entry.rating} of 5 stars`}
                          >
                            {"★".repeat(entry.rating)}
                            <span>{"★".repeat(5 - entry.rating)}</span>
                          </span>
                        </div>
                        <p className={styles.muted}>
                          {formatWhen(entry.brewedAt)} ·{" "}
                          {tasteLabel(entry.taste).toLowerCase()}
                          {entry.waterGrams
                            ? ` · ${entry.waterGrams}g / ${entry.doseGrams}g`
                            : null}
                        </p>
                        {entry.originId || entry.processId || entry.varietalId ? (
                          <div className={styles.logBeanBadges}>
                            {(() => {
                              const origin = getOriginCard(entry.originId);
                              const process = getProcessCard(entry.processId);
                              const varietal = getVarietalCard(entry.varietalId);
                              return (
                                <>
                                  {origin ? (
                                    <Link
                                      href={`/share/card/${origin.id}`}
                                      className={styles.logBeanBadge}
                                    >
                                      {origin.flag} {origin.name}
                                    </Link>
                                  ) : null}
                                  {process ? (
                                    <Link
                                      href={`/share/card/${process.id}`}
                                      className={styles.logBeanBadge}
                                    >
                                      ✦ {process.name}
                                    </Link>
                                  ) : null}
                                  {varietal ? (
                                    <Link
                                      href={`/share/card/${varietal.id}`}
                                      className={styles.logBeanBadge}
                                    >
                                      ◆ {varietal.name}
                                    </Link>
                                  ) : null}
                                </>
                              );
                            })()}
                          </div>
                        ) : null}
                        {entry.notes.length ? (
                          <div className={styles.chips}>
                            {entry.notes.map((note) => (
                              <span
                                key={note}
                                className={styles.chipSmall}
                                style={noteChipStyle(note)}
                              >
                                {note}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {entry.comment ? (
                          <p className={styles.logComment}>“{entry.comment}”</p>
                        ) : null}
                        {entry.recipeSlug ? (
                          <div className={styles.logItemActions}>
                            <Link
                              href={`/brew/${entry.recipeSlug}`}
                              className={styles.brewAgainLink}
                            >
                              Brew Again →
                            </Link>
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className={styles.deleteButton}
                        onClick={() => void remove(entry)}
                        aria-label={`Delete ${entry.recipeTitle} brew`}
                      >
                        ×
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            {filteredList.length > visibleCount ? (
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Show older brews
              </button>
            ) : null}
          </>
        )}
      </section>
    </MotionConfig>
  );
}
