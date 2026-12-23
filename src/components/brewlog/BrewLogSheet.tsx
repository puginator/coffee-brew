"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useAuthState } from "@/components/auth/useAuthState";
import { BrewTradingCard } from "@/components/cards/BrewTradingCard";
import { CollectibleTradingCard } from "@/components/cards/CollectibleTradingCard";
import { FlavorWheel } from "@/components/brewlog/FlavorWheel";
import { addBrewLog, listBrewLogs, nextTimeTip, noteChipStyle, tasteLabel } from "@/lib/brewLog";
import { HOLO_UNLOCK_BREWS, summarizeCardProgress, type CardProgress } from "@/lib/cards";
import {
  ORIGIN_CARDS,
  PROCESS_CARDS,
  VARIETAL_CARDS,
  VARIANT_META,
  getOriginCard,
  getProcessCard,
  getVarietalCard,
  getSuggestedNotesForBrew,
  summarizeCollectibleProgress,
  type CollectibleCard,
  type CollectibleProgress,
} from "@/lib/collectibles";
import { errorMessage } from "@/lib/errors";
import type { Recipe } from "@/lib/types";
import styles from "@/styles/brewlog.module.css";

interface BrewLogSheetProps {
  recipe: Recipe;
  waterGrams: number;
  doseGrams: number;
  elapsedSec: number;
  /** This brew was saved before the sheet opened (a reload, or stepping back and finishing again). */
  alreadyLogged: boolean;
  onLogged: () => void;
}

const TASTE_FACES: Record<string, string> = {
  Sour: "😖",
  Bright: "🙂",
  Balanced: "😌",
  Rich: "😋",
  Bitter: "😬",
};

function StarBurst({ seed }: { seed: number }) {
  // Eight sparks fly out from the star that was tapped.
  return (
    <span className={styles.burst} aria-hidden key={seed}>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return (
          <motion.span
            key={index}
            className={styles.spark}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * 26,
              y: Math.sin(angle) * 26,
              opacity: 0,
              scale: 0.3,
            }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}

// Fixed scatter (a cheap hash of the index) so renders stay pure and every burst looks lively.
function scatter(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

const BEANS = Array.from({ length: 22 }, (_, index) => ({
  id: index,
  x: (scatter(index, 1) - 0.5) * 320,
  peak: -120 - scatter(index, 2) * 140,
  spin: (scatter(index, 3) - 0.5) * 720,
  delay: scatter(index, 4) * 0.12,
  size: 10 + scatter(index, 5) * 8,
}));

function BeanConfetti() {
  const beans = BEANS;
  return (
    <span className={styles.confetti} aria-hidden>
      {beans.map((bean) => (
        <motion.svg
          key={bean.id}
          viewBox="0 0 20 28"
          width={bean.size}
          height={bean.size * 1.4}
          className={styles.bean}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{
            x: bean.x,
            y: [0, bean.peak, 160],
            rotate: bean.spin,
            opacity: [1, 1, 0],
          }}
          transition={{
            duration: 1.4,
            delay: bean.delay,
            ease: ["easeOut", "easeIn"],
            times: [0, 0.4, 1],
          }}
        >
          <ellipse cx="10" cy="14" rx="9" ry="13" fill="#6b3f24" />
          <path
            d="M10 2 C5 10, 15 18, 10 26"
            stroke="#2b170c"
            strokeWidth="2"
            fill="none"
          />
        </motion.svg>
      ))}
    </span>
  );
}

export function BrewLogSheet({
  recipe,
  waterGrams,
  doseGrams,
  elapsedSec,
  alreadyLogged,
  onLogged,
}: BrewLogSheetProps) {
  // Read once: saving flips the prop, and the card reveal should still play.
  const [loggedBefore] = useState(alreadyLogged);
  const { user } = useAuthState();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [burst, setBurst] = useState<{ star: number; seed: number } | null>(
    null,
  );
  const [taste, setTaste] = useState(0);
  const [notes, setNotes] = useState<string[]>([]);
  const [originId, setOriginId] = useState<string>("");
  const [processId, setProcessId] = useState<string>("");
  const [varietalId, setVarietalId] = useState<string>("");
  const [comment, setComment] = useState("");
  const [showWheel, setShowWheel] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [cardProgress, setCardProgress] = useState<CardProgress | null>(null);
  const [unlockedCollectibles, setUnlockedCollectibles] = useState<
    Array<{ card: CollectibleCard; progress: CollectibleProgress }>
  >([]);

  const label = tasteLabel(taste);
  const tip = nextTimeTip(taste);
  const selectedOrigin = getOriginCard(originId);
  const selectedProcess = getProcessCard(processId);
  const selectedVarietal = getVarietalCard(varietalId);
  const suggestedNotes = getSuggestedNotesForBrew(
    originId,
    processId,
    varietalId,
  );

  if (dismissed) return null;

  if (loggedBefore) {
    return (
      <section className={styles.sheet}>
        <p className={styles.muted}>
          This brew is in your log. Restart to brew another.
        </p>
        <div className={styles.savedActionsRow}>
          <Link href="/log" className={styles.primaryButton}>
            Open brew log
          </Link>
        </div>
      </section>
    );
  }

  async function save() {
    if (!rating) {
      setError("Tap a star rating first.");
      return;
    }
    setStatus("saving");
    setError("");
    try {
      await addBrewLog(
        {
          recipeId: recipe.id,
          recipeSlug: recipe.slug,
          recipeTitle: recipe.title,
          brewer: recipe.brewer,
          coverImageUrl: recipe.coverImageUrl,
          waterGrams,
          doseGrams,
          rating,
          taste,
          notes,
          comment: comment.trim(),
          originId: originId || undefined,
          processId: processId || undefined,
          varietalId: varietalId || undefined,
          brewedAt: new Date().toISOString(),
        },
        Boolean(user),
      );
      onLogged();
      try {
        const updatedLogs = await listBrewLogs(Boolean(user));
        setCardProgress(summarizeCardProgress(recipe, updatedLogs));
        const earned: Array<{
          card: CollectibleCard;
          progress: CollectibleProgress;
        }> = [];
        if (selectedOrigin) {
          earned.push({
            card: selectedOrigin,
            progress: summarizeCollectibleProgress(selectedOrigin, updatedLogs),
          });
        }
        if (selectedProcess) {
          earned.push({
            card: selectedProcess,
            progress: summarizeCollectibleProgress(selectedProcess, updatedLogs),
          });
        }
        if (selectedVarietal) {
          earned.push({
            card: selectedVarietal,
            progress: summarizeCollectibleProgress(
              selectedVarietal,
              updatedLogs,
            ),
          });
        }
        setUnlockedCollectibles(earned);
      } catch {
        setCardProgress(null);
        setUnlockedCollectibles([]);
      }
      setStatus("saved");
    } catch (saveError) {
      setStatus("idle");
      setError(`Not saved: ${errorMessage(saveError)}`);
    }
  }

  function toggleNote(note: string) {
    setNotes((current) =>
      current.includes(note)
        ? current.filter((n) => n !== note)
        : [...current, note],
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        className={styles.sheet}
        initial={{ y: 60, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 180, damping: 20 }}
        aria-label="Log this brew"
      >
        <AnimatePresence mode="wait" initial={false}>
          {status === "saved" ? (
            <motion.div
              key="saved"
              className={styles.savedState}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
            >
              <BeanConfetti />
              <motion.span
                className={styles.check}
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 12,
                  delay: 0.1,
                }}
              >
                ✓
              </motion.span>
              <h3>
                {cardProgress?.tier === "gold-holo"
                  ? "★ Gold Holo Unlocked!"
                  : cardProgress?.brewCount === HOLO_UNLOCK_BREWS
                    ? "★ Holo Foil Unlocked!"
                    : "Logged!"}
              </h3>
              <p className={styles.muted}>{tip}</p>
              {cardProgress ? (
                <>
                  <p className={styles.unlockBanner}>
                    {cardProgress.tier === "gold-holo"
                      ? `Gold Holo ★ minted for ${recipe.title} (${cardProgress.brewCount} brews)`
                      : cardProgress.isHolo
                        ? `Holo Foil ★ unlocked for ${recipe.title} (${cardProgress.brewCount} brews)`
                        : `Card stamped! ${cardProgress.brewCount}/${HOLO_UNLOCK_BREWS} brews toward Holo Foil`}
                  </p>
                  <motion.div
                    className={styles.revealCardWrap}
                    initial={{ scale: 0.72, rotateY: 180, opacity: 0 }}
                    animate={{ scale: 1, rotateY: 0, opacity: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 190,
                      damping: 18,
                      delay: 0.16,
                    }}
                  >
                    <BrewTradingCard
                      recipe={recipe}
                      progress={cardProgress}
                      imageSizes="260px"
                    />
                  </motion.div>
                </>
              ) : null}
              {unlockedCollectibles.length > 0 ? (
                <div className={styles.collectibleRevealSection}>
                  <p className={styles.unlockBanner}>
                    {unlockedCollectibles
                      .map(
                        ({ card, progress }) =>
                          `${card.name}: ${VARIANT_META[progress.tier].label} (${progress.brewCount}×)`,
                      )
                      .join(" · ")}
                  </p>
                  <div className={styles.collectibleRevealGrid}>
                    {unlockedCollectibles.map(({ card, progress }) => (
                      <div
                        key={`${card.kind}:${card.id}`}
                        className={styles.revealCardWrap}
                      >
                        <CollectibleTradingCard
                          card={card}
                          progress={progress}
                          imageSizes="240px"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              {!user ? (
                <p className={styles.muted}>
                  Saved on this device. Sign in to keep your log everywhere.
                </p>
              ) : null}
              <div className={styles.savedActionsRow}>
                <Link href="/log" className={styles.primaryButton}>
                  Open brew log
                </Link>
                <Link href="/collection" className={styles.ghostButton}>
                  {unlockedCollectibles.length > 0
                    ? "View Collection"
                    : "Browse Collection"}
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0, y: -12 }}>
              <header className={styles.sheetHeader}>
                <div className={styles.steamWrap}>
                  <span className={styles.steam} />
                  <span className={styles.steam} />
                  <span className={styles.steam} />
                  <Image
                    src={recipe.coverImageUrl}
                    alt=""
                    width={64}
                    height={80}
                    className={styles.sheetImage}
                    style={{ width: "auto" }}
                  />
                </div>
                <div>
                  <h3>How was it?</h3>
                  <p className={styles.muted}>
                    {recipe.title} · {waterGrams}g water · {doseGrams}g coffee ·{" "}
                    {Math.floor(elapsedSec / 60)}:
                    {String(elapsedSec % 60).padStart(2, "0")}
                  </p>
                </div>
              </header>

              <div
                className={styles.stars}
                role="radiogroup"
                aria-label="Rating"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const lit = star <= (hoverRating || rating);
                  return (
                    <motion.button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      className={styles.star}
                      data-lit={lit}
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => {
                        setRating(star);
                        setBurst({ star, seed: Date.now() });
                        setError("");
                      }}
                      animate={
                        lit
                          ? { scale: [1, 1.35, 1], rotate: [0, -12, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{
                        duration: 0.35,
                        delay: lit && !hoverRating ? (star - 1) * 0.05 : 0,
                      }}
                      whileTap={{ scale: 0.8 }}
                    >
                      ★
                      {burst?.star === star ? (
                        <StarBurst seed={burst.seed} />
                      ) : null}
                    </motion.button>
                  );
                })}
              </div>

              <label className={styles.tasteLabel}>
                <span className={styles.fieldLabel}>Taste</span>
                <span className={styles.tasteReadout} aria-live="polite">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={label}
                      initial={{ y: 14, opacity: 0, scale: 0.6 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: -14, opacity: 0, scale: 0.6 }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 22,
                      }}
                    >
                      <span aria-hidden className={styles.face}>
                        {TASTE_FACES[label]}
                      </span>
                      {label}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={Math.round(taste * 100)}
                  onChange={(event) =>
                    setTaste(Number(event.target.value) / 100)
                  }
                  className={styles.tasteSlider}
                  aria-valuetext={label}
                />
                <span className={styles.tasteEnds}>
                  <span>Sour</span>
                  <span>Balanced</span>
                  <span>Bitter</span>
                </span>
              </label>

              <div className={styles.beanPickerRow}>
                <label className={styles.beanField}>
                  <span>Coffee Origin (Country Card)</span>
                  <select
                    value={originId}
                    onChange={(event) => setOriginId(event.target.value)}
                    className={styles.beanSelect}
                    aria-label="Coffee origin country"
                  >
                    <option value="">Select country (optional)</option>
                    {ORIGIN_CARDS.map((origin) => (
                      <option key={origin.id} value={origin.id}>
                        {origin.flag} {origin.name} — {origin.subtitle}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={styles.beanField}>
                  <span>Processing Method (Process Card)</span>
                  <select
                    value={processId}
                    onChange={(event) => setProcessId(event.target.value)}
                    className={styles.beanSelect}
                    aria-label="Coffee processing method"
                  >
                    <option value="">Select process (optional)</option>
                    {PROCESS_CARDS.map((process) => (
                      <option key={process.id} value={process.id}>
                        {process.name} — {process.subtitle}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className={styles.beanField}>
                <span>Cultivar / Varietal Card</span>
                <select
                  value={varietalId}
                  onChange={(event) => setVarietalId(event.target.value)}
                  className={styles.beanSelect}
                  aria-label="Coffee cultivar or varietal"
                >
                  <option value="">Select varietal (optional)</option>
                  {VARIETAL_CARDS.map((varietal) => (
                    <option key={varietal.id} value={varietal.id}>
                      {varietal.name} — {varietal.subtitle}
                    </option>
                  ))}
                </select>
              </label>

              {suggestedNotes.length > 0 ? (
                <div className={styles.suggestedBox}>
                  <span className={styles.suggestedTitle}>
                    Tasting notes for{" "}
                    {[
                      selectedOrigin?.name,
                      selectedProcess?.name,
                      selectedVarietal?.name,
                    ]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    — tap what you taste
                  </span>
                  <div className={styles.suggestedChips}>
                    {suggestedNotes.map((note) => {
                      const active = notes.includes(note);
                      return (
                        <button
                          key={note}
                          type="button"
                          className={styles.suggestedChip}
                          data-active={active}
                          style={
                            active ? noteChipStyle(note) : undefined
                          }
                          onClick={() => toggleNote(note)}
                        >
                          {active ? "✓ " : "+ "}
                          {note}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <AnimatePresence initial={false}>
                {notes.length ? (
                  <motion.div
                    className={styles.chips}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <AnimatePresence>
                      {notes.map((note) => (
                        <motion.button
                          layout
                          key={note}
                          type="button"
                          className={styles.chip}
                          style={noteChipStyle(note)}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 25,
                          }}
                          onClick={() => toggleNote(note)}
                          aria-label={`Remove ${note}`}
                        >
                          {note} ×
                        </motion.button>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <button
                type="button"
                className={styles.foldToggle}
                aria-expanded={showWheel}
                onClick={() => setShowWheel((value) => !value)}
              >
                <motion.span
                  animate={{ rotate: showWheel ? 90 : 0 }}
                  className={styles.foldArrow}
                >
                  ▸
                </motion.span>
                {showWheel
                  ? "Hide flavor wheel"
                  : notes.length
                    ? "Add more flavor notes"
                    : "Add flavor notes"}
              </button>

              <AnimatePresence initial={false}>
                {showWheel ? (
                  <motion.div
                    className={styles.fold}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 26 }}
                  >
                    <FlavorWheel selected={notes} onToggle={toggleNote} />
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <input
                className={styles.comment}
                placeholder="Note (optional): beans, grind, anything"
                maxLength={500}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />

              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={tip}
                  className={styles.tip}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.2 }}
                >
                  <strong>Next time</strong>
                  {tip}
                </motion.p>
              </AnimatePresence>

              {error ? <p className={styles.error}>{error}</p> : null}

              <div className={styles.actions}>
                <motion.button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => void save()}
                  disabled={status === "saving"}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {status === "saving" ? "Saving…" : "Save to log"}
                </motion.button>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => setDismissed(true)}
                >
                  Skip
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </MotionConfig>
  );
}
