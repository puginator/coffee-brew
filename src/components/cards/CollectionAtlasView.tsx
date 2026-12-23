"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthState } from "@/components/auth/useAuthState";
import {
  BREW_LOG_UPDATED_EVENT,
  OTHER_BREWER,
  addBrewLog,
  listBrewLogs,
  noteChipStyle,
  type BrewLogEntry,
} from "@/lib/brewLog";
import {
  ALL_COLLECTIBLE_CARDS,
  ORIGIN_CARDS,
  PROCESS_CARDS,
  VARIETAL_CARDS,
  VARIANT_META,
  VARIANT_ORDER,
  getSuggestedNotesForBrew,
  summarizeCollectibleProgress,
  type CollectibleCard,
  type CollectibleVariantTier,
  type OriginRegion,
} from "@/lib/collectibles";
import { buildSeedRecipes } from "@/lib/data/legacy";
import { errorMessage } from "@/lib/errors";
import { buildCollectibleShareUrl, shareOrCopy } from "@/lib/share";
import { CollectibleTradingCard } from "@/components/cards/CollectibleTradingCard";
import styles from "@/styles/cards.module.css";
import brewStyles from "@/styles/brewlog.module.css";
import shell from "@/styles/shell.module.css";

type DeckTab = "all" | "origin" | "process" | "varietal";
type SubFilter = "all" | OriginRegion | "collected" | "foil";

const BREWERS = buildSeedRecipes();

export function CollectionAtlasView() {
  const { user, isLoading: authLoading } = useAuthState();
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [deckTab, setDeckTab] = useState<DeckTab>("all");
  const [subFilter, setSubFilter] = useState<SubFilter>("all");
  const [query, setQuery] = useState("");
  const [binderMode, setBinderMode] = useState(false);
  const [showAllBacks, setShowAllBacks] = useState(false);
  const [previewVariant, setPreviewVariant] =
    useState<CollectibleVariantTier | null>(null);

  // Random draw modal
  const [drawnCard, setDrawnCard] = useState<{
    card: CollectibleCard;
    drawId: number;
  } | null>(null);
  const [drawRevealed, setDrawRevealed] = useState(false);

  // Quick Tasting Log modal (stamp an origin/process directly from the atlas)
  const [quickLogTarget, setQuickLogTarget] = useState<CollectibleCard | null>(
    null,
  );
  const [quickOriginId, setQuickOriginId] = useState<string>("");
  const [quickProcessId, setQuickProcessId] = useState<string>("");
  const [quickVarietalId, setQuickVarietalId] = useState<string>("");
  const [quickRating, setQuickRating] = useState<number>(4);
  const [quickNotes, setQuickNotes] = useState<string[]>([]);
  const [quickComment, setQuickComment] = useState<string>("");
  // Empty means a café or any brewer outside the deck: no brewer card gets credit.
  const [quickBrewerId, setQuickBrewerId] = useState("");
  const [quickError, setQuickError] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  const [shareMessage, setShareMessage] = useState("");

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
    if (!drawnCard && !quickLogTarget) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawnCard(null);
        setQuickLogTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawnCard, quickLogTarget]);

  const progressMap = useMemo(() => {
    const map = new Map<
      string,
      ReturnType<typeof summarizeCollectibleProgress>
    >();
    for (const card of ALL_COLLECTIBLE_CARDS) {
      map.set(`${card.kind}:${card.id}`, summarizeCollectibleProgress(card, logs));
    }
    return map;
  }, [logs]);

  const stats = useMemo(() => {
    let originsUnlocked = 0;
    let processesUnlocked = 0;
    let varietalsUnlocked = 0;
    let foilVariants = 0;
    let mythicCount = 0;

    for (const card of ALL_COLLECTIBLE_CARDS) {
      const p = progressMap.get(`${card.kind}:${card.id}`);
      if (!p) continue;
      if (p.isUnlocked) {
        if (card.kind === "origin") originsUnlocked += 1;
        else if (card.kind === "process") processesUnlocked += 1;
        else varietalsUnlocked += 1;
      }
      if (p.isFoil) foilVariants += 1;
      if (p.isGold) mythicCount += 1;
    }

    return {
      originsUnlocked,
      processesUnlocked,
      varietalsUnlocked,
      totalUnlocked: originsUnlocked + processesUnlocked + varietalsUnlocked,
      foilVariants,
      mythicCount,
    };
  }, [progressMap]);

  const filteredCards = useMemo(() => {
    const trimmed = query.toLowerCase().trim();
    return ALL_COLLECTIBLE_CARDS.filter((card) => {
      if (deckTab !== "all" && card.kind !== deckTab) return false;

      const progress = progressMap.get(`${card.kind}:${card.id}`);
      if (subFilter === "collected" && !progress?.isUnlocked) return false;
      if (subFilter === "foil" && !progress?.isFoil && !previewVariant) {
        return false;
      }
      if (
        (subFilter === "africa" ||
          subFilter === "latin-america" ||
          subFilter === "asia-pacific") &&
        (card.kind !== "origin" || card.region !== subFilter)
      ) {
        return false;
      }

      if (trimmed) {
        const kindLabel =
          card.kind === "origin"
            ? card.regionLabel
            : card.kind === "process"
              ? card.categoryLabel
              : card.lineageLabel;
        const haystack = [card.name, card.subtitle, kindLabel, ...card.tastingNotes]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(trimmed)) return false;
      }

      return true;
    });
  }, [deckTab, previewVariant, progressMap, query, subFilter]);

  function handleDrawRandom() {
    const pool =
      filteredCards.length > 0 ? filteredCards : ALL_COLLECTIBLE_CARDS;
    const candidates =
      pool.length > 1 && drawnCard
        ? pool.filter(
            (item) =>
              `${item.kind}:${item.id}` !==
              `${drawnCard.card.kind}:${drawnCard.card.id}`,
          )
        : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setDrawRevealed(false);
    setDrawnCard({ card: picked, drawId: Date.now() });
  }

  function openQuickLog(card: CollectibleCard) {
    setQuickLogTarget(card);
    setQuickOriginId(card.kind === "origin" ? card.id : "");
    setQuickProcessId(card.kind === "process" ? card.id : "");
    setQuickVarietalId(card.kind === "varietal" ? card.id : "");
    setQuickRating(4);
    setQuickNotes(card.tastingNotes.slice(0, 2));
    setQuickComment("");
    setQuickBrewerId("");
    setQuickError("");
  }

  async function handleShareCard(card: CollectibleCard) {
    const progress = progressMap.get(`${card.kind}:${card.id}`);
    const url = buildCollectibleShareUrl(
      window.location.origin,
      card.id,
      previewVariant ?? progress?.tier,
    );
    const result = await shareOrCopy(
      url,
      `${card.name} collectible card`,
      `Check out the ${card.name} coffee collectible card`,
    );
    setShareMessage(
      result === "shared"
        ? `Shared ${card.name}`
        : result === "copied"
          ? `Copied link for ${card.name}`
          : url,
    );
  }

  const quickSuggestedNotes = useMemo(
    () =>
      getSuggestedNotesForBrew(quickOriginId, quickProcessId, quickVarietalId),
    [quickOriginId, quickProcessId, quickVarietalId],
  );

  async function saveQuickLog() {
    if (!quickLogTarget || quickSaving) return;
    setQuickSaving(true);
    setQuickError("");
    const brewed = BREWERS.find((recipe) => recipe.id === quickBrewerId);
    try {
      await addBrewLog(
        {
          recipeId: brewed?.id ?? "",
          recipeSlug: brewed?.slug ?? "",
          recipeTitle: brewed?.title ?? `${quickLogTarget.name} cup`,
          brewer: brewed?.brewer ?? OTHER_BREWER,
          coverImageUrl: brewed?.coverImageUrl ?? quickLogTarget.imageUrl,
          waterGrams: brewed?.versions[0].baseWaterGrams ?? 0,
          doseGrams: brewed?.versions[0].baseDoseGrams ?? 0,
          rating: quickRating,
          taste: 0,
          notes: quickNotes,
          comment: quickComment.trim(),
          originId: quickOriginId || undefined,
          processId: quickProcessId || undefined,
          varietalId: quickVarietalId || undefined,
          brewedAt: new Date().toISOString(),
        },
        Boolean(user),
      );
      setQuickLogTarget(null);
    } catch (error) {
      setQuickError(`Not saved: ${errorMessage(error)}`);
    } finally {
      setQuickSaving(false);
    }
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <div className={styles.introTop}>
          <div>
            <h1 className={shell.pageTitle}>Origin, Process &amp; Varietal Collection</h1>
            <p className={shell.pageSubtitle}>
              Collect trading cards for {ORIGIN_CARDS.length} origins, {PROCESS_CARDS.length}{" "}
              processes, and {VARIETAL_CARDS.length} cultivars. Log brews to unlock tasting notes and
              evolve cards from <strong>First Press</strong> → <strong>Reserve</strong> →{" "}
              <strong>Holo ★</strong> → <strong>Mythic Gold ✦</strong>.
            </p>
          </div>
          <button
            type="button"
            className={styles.drawButton}
            onClick={handleDrawRandom}
          >
            ✦ Draw Random Card
          </button>
        </div>

        <div className={shell.chipRow}>
          <span className={shell.chip}>
            {stats.originsUnlocked}/{ORIGIN_CARDS.length} Origins
          </span>
          <span className={shell.chip}>
            {stats.processesUnlocked}/{PROCESS_CARDS.length} Processes
          </span>
          <span className={shell.chip}>
            {stats.varietalsUnlocked}/{VARIETAL_CARDS.length} Varietals
          </span>
          <span className={shell.chip}>
            {stats.foilVariants} Foil / Holo Variants
          </span>
          {stats.mythicCount > 0 ? (
            <span className={shell.chip}>
              {stats.mythicCount} Mythic Gold ✦
            </span>
          ) : null}
        </div>
        {shareMessage ? (
          <p className={shell.bannerSuccess} style={{ marginTop: "0.75rem" }}>
            {shareMessage}
          </p>
        ) : null}
      </div>

      {/* Primary Deck Tabs */}
      <div
        className={styles.filterRow}
        role="tablist"
        aria-label="Choose collectible card deck"
      >
        <button
          type="button"
          role="tab"
          aria-selected={deckTab === "all"}
          className={styles.filterPill}
          data-active={deckTab === "all"}
          onClick={() => {
            setDeckTab("all");
            setSubFilter("all");
          }}
        >
          All Cards
          <span className={styles.filterCount}>
            {ALL_COLLECTIBLE_CARDS.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={deckTab === "origin"}
          className={styles.filterPill}
          data-active={deckTab === "origin"}
          onClick={() => {
            setDeckTab("origin");
            setSubFilter("all");
          }}
        >
          Coffee Countries (Origins)
          <span className={styles.filterCount}>{ORIGIN_CARDS.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={deckTab === "process"}
          className={styles.filterPill}
          data-active={deckTab === "process"}
          onClick={() => {
            setDeckTab("process");
            setSubFilter("all");
          }}
        >
          Processing Methods
          <span className={styles.filterCount}>{PROCESS_CARDS.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={deckTab === "varietal"}
          className={styles.filterPill}
          data-active={deckTab === "varietal"}
          onClick={() => {
            setDeckTab("varietal");
            setSubFilter("all");
          }}
        >
          Cultivars (Varietals)
          <span className={styles.filterCount}>{VARIETAL_CARDS.length}</span>
        </button>
      </div>

      {/* Search + View Toggles */}
      <div className={`${shell.sectionGap} ${styles.libraryToolbar}`}>
        <div className={shell.searchWrap} style={{ flex: "1 1 260px" }}>
          <input
            className={shell.searchInput}
            aria-label="Search origins, processes, or tasting notes"
            placeholder="Search country, process, or tasting note (e.g. Jasmine, Honey)"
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
            onClick={() => setShowAllBacks((prev) => !prev)}
          >
            {showAllBacks ? "Show Fronts ↺" : "Flip All Backs ↻"}
          </button>
        </div>
      </div>

      {/* Region / Collected Sub-Filters */}
      <div className={styles.filterRow} aria-label="Filter collection">
        {(
          [
            { key: "all", label: "All" },
            ...(deckTab === "origin" || deckTab === "all"
              ? [
                  { key: "africa", label: "East Africa" },
                  { key: "latin-america", label: "Latin America" },
                  { key: "asia-pacific", label: "Asia-Pacific" },
                ]
              : []),
            { key: "collected", label: "Collected" },
            { key: "foil", label: "Foil & Holo ★" },
          ] as Array<{ key: SubFilter; label: string }>
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            className={clsx(
              styles.filterPill,
              item.key === "foil" && styles.filterPillHolo,
            )}
            data-active={subFilter === item.key}
            onClick={() => setSubFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Variant Preview Bar */}
      <div className={styles.variantBar} aria-label="Preview card variants">
        <span className={styles.variantBarLabel}>Variant View:</span>
        <button
          type="button"
          className={styles.variantChip}
          data-active={previewVariant === null}
          onClick={() => setPreviewVariant(null)}
        >
          Your Progress
        </button>
        {VARIANT_ORDER.map((tier) => (
          <button
            key={tier}
            type="button"
            className={styles.variantChip}
            data-active={previewVariant === tier}
            onClick={() => setPreviewVariant(tier)}
          >
            {VARIANT_META[tier].label}
          </button>
        ))}
      </div>

      {/* Card Grid */}
      <section className={shell.sectionGap}>
        {filteredCards.length === 0 ? (
          <div className={styles.emptyState}>
            No cards match that filter yet. Try switching Variant View or logging a brew to unlock new cards!
          </div>
        ) : (
          <div className={clsx(styles.grid, binderMode && styles.gridBinder)}>
            {filteredCards.map((card) => {
              const progress = progressMap.get(`${card.kind}:${card.id}`);
              return (
                <div key={`${card.kind}:${card.id}`} className={styles.cardSlot}>
                  <CollectibleTradingCard
                    card={card}
                    progress={progress}
                    previewVariant={previewVariant}
                    flipped={showAllBacks ? true : undefined}
                  />
                  <div className={styles.collectibleFooterBar}>
                    <span>
                      {progress && progress.brewCount > 0
                        ? `${progress.brewCount} ${progress.brewCount === 1 ? "brew" : "brews"} · ${VARIANT_META[progress.tier].shortLabel}`
                        : "Uncollected · 0 brews"}
                    </span>
                    <div className={styles.collectibleFooterActions}>
                      <button
                        type="button"
                        className={styles.collectibleQuickLog}
                        onClick={() => void handleShareCard(card)}
                      >
                        Share
                      </button>
                      <button
                        type="button"
                        className={styles.collectibleQuickLog}
                        onClick={() => openQuickLog(card)}
                      >
                        + Log Cup
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Random Draw Modal */}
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
            aria-label="Random collectible card draw"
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
                  <span className={styles.drawKicker}>
                    {drawnCard.card.kind === "origin"
                      ? "ORIGIN ATLAS PULL"
                      : drawnCard.card.kind === "process"
                        ? "PROCESS LAB PULL"
                        : "VARIETAL LAB PULL"}
                  </span>
                  <h2>
                    {drawRevealed ? drawnCard.card.name : "Mystery Card Drawn"}
                  </h2>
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

              <div className={styles.drawCardWrap}>
                <CollectibleTradingCard
                  card={drawnCard.card}
                  progress={progressMap.get(
                    `${drawnCard.card.kind}:${drawnCard.card.id}`,
                  )}
                  previewVariant={previewVariant}
                  flipped={!drawRevealed}
                  onFlippedChange={(nextFlipped) =>
                    setDrawRevealed(!nextFlipped)
                  }
                  size="hero"
                />
              </div>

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
                    <button
                      type="button"
                      className={styles.actionPrimary}
                      onClick={() => {
                        const target = drawnCard.card;
                        setDrawnCard(null);
                        openQuickLog(target);
                      }}
                    >
                      Log This{" "}
                      {drawnCard.card.kind === "origin"
                        ? "Origin"
                        : drawnCard.card.kind === "process"
                          ? "Process"
                          : "Varietal"}
                    </button>
                    <button
                      type="button"
                      className={styles.actionGhost}
                      onClick={() => void handleShareCard(drawnCard.card)}
                    >
                      Share Card
                    </button>
                    <Link className={styles.actionGhost} href="/">
                      Pick a Brewer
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

      {/* Quick Tasting Log Modal */}
      <AnimatePresence>
        {quickLogTarget ? (
          <motion.div
            className={styles.drawBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickLogTarget(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Log a cup for ${quickLogTarget.name}`}
          >
            <motion.div
              className={styles.drawModal}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.drawModalHead}>
                <div>
                  <span className={styles.drawKicker}>QUICK TASTING STAMP</span>
                  <h2>Log a {quickLogTarget.name} Cup</h2>
                </div>
                <button
                  type="button"
                  className={styles.drawClose}
                  onClick={() => setQuickLogTarget(null)}
                  aria-label="Close quick log modal"
                >
                  ×
                </button>
              </div>

              <div className={brewStyles.beanPickerRow}>
                <label className={brewStyles.beanField}>
                  <span>Origin Country</span>
                  <select
                    value={quickOriginId}
                    onChange={(event) => setQuickOriginId(event.target.value)}
                    className={brewStyles.beanSelect}
                  >
                    <option value="">None selected</option>
                    {ORIGIN_CARDS.map((origin) => (
                      <option key={origin.id} value={origin.id}>
                        {origin.flag} {origin.name} ({origin.regionLabel})
                      </option>
                    ))}
                  </select>
                </label>

                <label className={brewStyles.beanField}>
                  <span>Processing Method</span>
                  <select
                    value={quickProcessId}
                    onChange={(event) => setQuickProcessId(event.target.value)}
                    className={brewStyles.beanSelect}
                  >
                    <option value="">None selected</option>
                    {PROCESS_CARDS.map((process) => (
                      <option key={process.id} value={process.id}>
                        {process.name} ({process.subtitle})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className={brewStyles.beanField}>
                <span>Cultivar / Varietal</span>
                <select
                  value={quickVarietalId}
                  onChange={(event) => setQuickVarietalId(event.target.value)}
                  className={brewStyles.beanSelect}
                >
                  <option value="">None selected</option>
                  {VARIETAL_CARDS.map((varietal) => (
                    <option key={varietal.id} value={varietal.id}>
                      {varietal.name} — {varietal.subtitle}
                    </option>
                  ))}
                </select>
              </label>

              <label className={brewStyles.beanField}>
                <span>Brewer</span>
                <select
                  value={quickBrewerId}
                  onChange={(event) => setQuickBrewerId(event.target.value)}
                  className={brewStyles.beanSelect}
                >
                  <option value="">Café or other brewer</option>
                  {BREWERS.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className={brewStyles.beanField}>
                <span>Rating</span>
                <div className={brewStyles.quickStars}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={brewStyles.quickStar}
                      data-lit={star <= quickRating}
                      onClick={() => setQuickRating(star)}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {quickSuggestedNotes.length > 0 ? (
                <div className={brewStyles.suggestedBox}>
                  <span className={brewStyles.suggestedTitle}>
                    Expected Tasting Notes (tap to toggle)
                  </span>
                  <div className={brewStyles.suggestedChips}>
                    {quickSuggestedNotes.map((note) => {
                      const active = quickNotes.includes(note);
                      return (
                        <button
                          key={note}
                          type="button"
                          className={brewStyles.suggestedChip}
                          data-active={active}
                          style={
                            active ? noteChipStyle(note) : undefined
                          }
                          onClick={() =>
                            setQuickNotes((prev) =>
                              prev.includes(note)
                                ? prev.filter((item) => item !== note)
                                : [...prev, note],
                            )
                          }
                        >
                          {active ? "✓ " : "+ "}
                          {note}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <input
                className={brewStyles.comment}
                placeholder="Roaster or tasting note (optional)"
                maxLength={500}
                value={quickComment}
                onChange={(event) => setQuickComment(event.target.value)}
              />

              {quickError ? (
                <p className={brewStyles.error} role="alert">
                  {quickError}
                </p>
              ) : null}

              <div className={styles.drawActions}>
                <button
                  type="button"
                  className={styles.actionPrimary}
                  disabled={
                    quickSaving ||
                    (!quickOriginId && !quickProcessId && !quickVarietalId)
                  }
                  onClick={() => void saveQuickLog()}
                >
                  {quickSaving ? "Stamping…" : "Stamp & Collect Card"}
                </button>
                <button
                  type="button"
                  className={styles.actionSubtle}
                  onClick={() => setQuickLogTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
