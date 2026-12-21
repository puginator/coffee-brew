"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useAuthState } from "@/components/auth/useAuthState";
import { listPublicRecipes } from "@/lib/repository";
import { listBrewLogs, type BrewLogEntry } from "@/lib/brewLog";
import { HOLO_UNLOCK_BREWS, summarizeCardProgress } from "@/lib/cards";
import { RecipeCard } from "@/components/cards/RecipeCard";
import styles from "@/styles/cards.module.css";
import shell from "@/styles/shell.module.css";
import type { Recipe } from "@/lib/types";

export function RecipeLibraryView() {
  const { user, isLoading: authLoading } = useAuthState();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [binderMode, setBinderMode] = useState(false);
  const [previewHolo, setPreviewHolo] = useState(false);
  const [showAllBacks, setShowAllBacks] = useState(false);
  const [flipCommand, setFlipCommand] = useState<boolean | null>(null);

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

    void listBrewLogs(Boolean(user))
      .then((entries) => {
        if (!ignore) setLogs(entries);
      })
      .catch(() => {
        if (!ignore) setLogs([]);
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, user]);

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

  const filtered = useMemo(() => {
    const trimmed = query.toLowerCase().trim();
    if (!trimmed) return recipes;
    return recipes.filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(trimmed) ||
        recipe.brewer.toLowerCase().includes(trimmed),
    );
  }, [query, recipes]);

  function toggleAllBacks() {
    const next = !showAllBacks;
    setShowAllBacks(next);
    setFlipCommand(next);
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <h1 className={shell.pageTitle}>Brew Card Library</h1>
        <p className={shell.pageSubtitle}>
          Vintage wax-pack brew cards with live pour specs on the back. Log {HOLO_UNLOCK_BREWS} brews on any card to unlock its Holographic Foil finish.
        </p>
        <div className={shell.chipRow}>
          <span className={shell.chip}>{recipes.length} Cards</span>
          <span className={shell.chip}>{brewedCardCount} Brewed</span>
          <span className={shell.chip}>
            {holoCount}/{recipes.length} Holo Unlocked
          </span>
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

      <section className={shell.sectionGap}>
        {loading ? <p>Loading cards...</p> : null}
        {!loading && !filtered.length ? (
          <div className={styles.emptyState}>
            No cards matched your search. Try a different brew method.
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
    </section>
  );
}
