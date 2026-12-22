"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthState } from "@/components/auth/useAuthState";
import { listPublicRecipes } from "@/lib/repository";
import {
  BREW_LOG_UPDATED_EVENT,
  listBrewLogs,
  type BrewLogEntry,
} from "@/lib/brewLog";
import {
  HOLO_UNLOCK_BREWS,
  getBrewerArchetype,
  summarizeCardProgress,
  type BrewerArchetypeKey,
} from "@/lib/cards";
import {
  ALL_COLLECTIBLE_CARDS,
  summarizeCollectibleProgress,
} from "@/lib/collectibles";
import { BrewTradingCard } from "@/components/cards/BrewTradingCard";
import { RecipeCard } from "@/components/cards/RecipeCard";
import styles from "@/styles/cards.module.css";
import shell from "@/styles/shell.module.css";
import type { Recipe } from "@/lib/types";

type DeckFilter = "all" | BrewerArchetypeKey | "holo";

const FILTER_OPTIONS: Array<{ key: DeckFilter; label: string }> = [
  { key: "all", label: "All Cards" },
  { key: "pour-over", label: "Pour-Over" },
  { key: "immersion", label: "Immersion" },
  { key: "pressure", label: "Pressure" },
  { key: "batch", label: "Batch Brew" },
  { key: "holo", label: "Holo ★" },
];

export function RecipeLibraryView() {
  const { user, isLoading: authLoading } = useAuthState();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<DeckFilter>("all");
  const [loading, setLoading] = useState(true);
  const [binderMode, setBinderMode] = useState(false);
  const [previewHolo, setPreviewHolo] = useState(false);
  const [showAllBacks, setShowAllBacks] = useState(false);
  const [flipCommand, setFlipCommand] = useState<boolean | null>(null);

  // Random wax-pack draw modal state
  const [drawnCard, setDrawnCard] = useState<{
    recipe: Recipe;
    cardNumber: number;
    drawId: number;
  } | null>(null);
  const [drawRevealed, setDrawRevealed] = useState(false);

  useEffect(() => {
    let ignore = false;

    void listPublicRecipes().then((items) => {
      if (ignore) return;
      setRecipes(items);
      setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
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
  }, [authLoading, user]);

  useEffect(() => {
    if (!drawnCard) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawnCard(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawnCard]);

  const progressMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof summarizeCardProgress>>();
    for (const recipe of recipes) {
      map.set(recipe.id, summarizeCardProgress(recipe, logs));
    }
    return map;
  }, [recipes, logs]);

  const holoCount = useMemo(
    () =>
      recipes.filter((recipe) => progressMap.get(recipe.id)?.isHolo).length,
    [progressMap, recipes],
  );

  const brewedCardCount = useMemo(
    () =>
      recipes.filter(
        (recipe) => (progressMap.get(recipe.id)?.brewCount ?? 0) > 0,
      ).length,
    [progressMap, recipes],
  );

  const collectiblesUnlocked = useMemo(
    () =>
      ALL_COLLECTIBLE_CARDS.filter(
        (card) => summarizeCollectibleProgress(card, logs).isUnlocked,
      ).length,
    [logs],
  );

  const filterCounts = useMemo(() => {
    const counts: Record<DeckFilter, number> = {
      all: recipes.length,
      "pour-over": 0,
      immersion: 0,
      pressure: 0,
      batch: 0,
      holo: 0,
    };
    for (const recipe of recipes) {
      counts[getBrewerArchetype(recipe.brewer).key] += 1;
      if (progressMap.get(recipe.id)?.isHolo || previewHolo) {
        counts.holo += 1;
      }
    }
    return counts;
  }, [previewHolo, progressMap, recipes]);

  const filtered = useMemo(() => {
    const trimmed = query.toLowerCase().trim();
    return recipes.filter((recipe) => {
      if (trimmed) {
        const matchesText =
          recipe.title.toLowerCase().includes(trimmed) ||
          recipe.brewer.toLowerCase().includes(trimmed);
        if (!matchesText) return false;
      }
      if (activeFilter === "all") return true;
      if (activeFilter === "holo") {
        return Boolean(progressMap.get(recipe.id)?.isHolo || previewHolo);
      }
      return getBrewerArchetype(recipe.brewer).key === activeFilter;
    });
  }, [activeFilter, previewHolo, progressMap, query, recipes]);

  function toggleAllBacks() {
    const next = !showAllBacks;
    setShowAllBacks(next);
    setFlipCommand(next);
  }

  function handleDrawRandom() {
    const pool = filtered.length > 0 ? filtered : recipes;
    if (!pool.length) return;
    const candidates =
      pool.length > 1 && drawnCard
        ? pool.filter((item) => item.id !== drawnCard.recipe.id)
        : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    const cardIndex = recipes.findIndex((item) => item.id === picked.id);
    setDrawRevealed(false);
    setDrawnCard({
      recipe: picked,
      cardNumber: cardIndex >= 0 ? cardIndex + 1 : 1,
      drawId: Date.now(),
    });
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <div className={styles.introTop}>
          <div>
            <h1 className={shell.pageTitle}>Brew Card Library</h1>
            <p className={shell.pageSubtitle}>
              Vintage wax-pack brew cards with engraved specs on the back. Log{" "}
              {HOLO_UNLOCK_BREWS} brews on any card to unlock its Holographic Foil
              finish—and stamp Origin &amp; Process collectibles when you log the
              beans.
            </p>
          </div>
          <div className={styles.introActions}>
            <Link href="/collection" className={styles.actionGhost}>
              Open Collection →
            </Link>
            <button
              type="button"
              className={styles.drawButton}
              onClick={handleDrawRandom}
              disabled={!recipes.length}
            >
              ✦ Draw Random Card
            </button>
          </div>
        </div>

        <div className={shell.chipRow}>
          <span className={shell.chip}>{recipes.length} Cards</span>
          <span className={shell.chip}>{brewedCardCount} Brewed</span>
          <span className={shell.chip}>
            {holoCount}/{recipes.length} Holo Unlocked
          </span>
          <Link href="/collection" className={shell.chip}>
            {collectiblesUnlocked}/{ALL_COLLECTIBLE_CARDS.length} Origins &amp;
            Processes
          </Link>
        </div>
      </div>

      <div className={`${shell.sectionGap} ${styles.libraryToolbar}`}>
        <div className={shell.searchWrap} style={{ flex: "1 1 260px" }}>
          <input
            className={shell.searchInput}
            aria-label="Search brew cards"
            placeholder="Search brewer or card title"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className={styles.deckToggles}>
          <button
            type="button"
            className={styles.toggleChip}
            data-active={binderMode}
            onClick={() => setBinderMode((prev) => !prev)}
          >
            {binderMode ? "Binder Pockets: On" : "Binder View"}
          </button>
          <button
            type="button"
            className={styles.toggleChip}
            data-active={showAllBacks}
            onClick={toggleAllBacks}
          >
            {showAllBacks ? "Show Fronts ↺" : "Flip All Backs ↻"}
          </button>
          <button
            type="button"
            className={clsx(styles.toggleChip, styles.toggleChipHolo)}
            data-active={previewHolo}
            onClick={() => setPreviewHolo((prev) => !prev)}
          >
            {previewHolo ? "Holo Preview: On ★" : "Preview Holo ★"}
          </button>
        </div>
      </div>

      <div className={styles.filterRow} role="tablist" aria-label="Filter cards by brew style">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            role="tab"
            aria-selected={activeFilter === option.key}
            className={clsx(
              styles.filterPill,
              option.key === "holo" && styles.filterPillHolo,
            )}
            data-active={activeFilter === option.key}
            onClick={() => setActiveFilter(option.key)}
          >
            {option.label}
            <span className={styles.filterCount}>{filterCounts[option.key]}</span>
          </button>
        ))}
      </div>

      <section className={shell.sectionGap}>
        {loading ? <p>Loading cards...</p> : null}
        {!loading && !filtered.length ? (
          <div className={styles.emptyState}>
            {activeFilter === "holo"
              ? `No Holo cards unlocked yet — brew and log any card ${HOLO_UNLOCK_BREWS} times (or toggle Preview Holo ★ to inspect them).`
              : "No cards matched your filter. Try a different brew style or search term."}
          </div>
        ) : null}
        <div className={clsx(styles.grid, binderMode && styles.gridBinder)}>
          {filtered.map((recipe, index) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              index={index}
              totalCards={recipes.length}
              progress={progressMap.get(recipe.id)}
              previewHolo={previewHolo}
              forceFlipped={flipCommand}
            />
          ))}
        </div>
      </section>

      {/* Wax-Pack Random Card Draw Modal */}
      <AnimatePresence>
        {drawnCard ? (
          <motion.div
            className={styles.drawBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawnCard(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Random brew card draw"
          >
            <motion.div
              className={styles.drawModal}
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.drawModalHead}>
                <div>
                  <span className={styles.drawKicker}>WAX-PACK PULL</span>
                  <h2>{drawRevealed ? drawnCard.recipe.title : "Mystery Brew Drawn"}</h2>
                </div>
                <button
                  type="button"
                  className={styles.drawClose}
                  onClick={() => setDrawnCard(null)}
                  aria-label="Close draw modal"
                >
                  ×
                </button>
              </div>

              <motion.div
                key={drawnCard.drawId}
                initial={{ rotateZ: -6, y: 26, opacity: 0 }}
                animate={{ rotateZ: 0, y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 20 }}
                className={styles.drawCardWrap}
              >
                <BrewTradingCard
                  recipe={drawnCard.recipe}
                  cardNumber={drawnCard.cardNumber}
                  totalCards={recipes.length}
                  progress={progressMap.get(drawnCard.recipe.id)}
                  previewHolo={previewHolo}
                  flipped={!drawRevealed}
                  onFlippedChange={(nextFlipped) => setDrawRevealed(!nextFlipped)}
                  size="hero"
                />
              </motion.div>

              <div className={styles.drawActions}>
                {!drawRevealed ? (
                  <button
                    type="button"
                    className={styles.actionPrimary}
                    onClick={() => setDrawRevealed(true)}
                  >
                    Reveal Card ↻
                  </button>
                ) : (
                  <>
                    <Link
                      className={styles.actionPrimary}
                      href={`/brew/${drawnCard.recipe.slug}`}
                    >
                      Brew This Card
                    </Link>
                    <Link
                      className={styles.actionGhost}
                      href={`/recipes/${drawnCard.recipe.slug}`}
                    >
                      Inspect
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  className={styles.actionSubtle}
                  onClick={handleDrawRandom}
                >
                  Draw Another ✦
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
