"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import clsx from "clsx";
import { formatSeconds, toRatioLabel } from "@/lib/brew/format";
import { contrastInk, noteChipStyle } from "@/lib/brewLog";
import {
  HOLO_UNLOCK_BREWS,
  formatMedallionRatio,
  getBrewerArchetype,
  getCupProfile,
  getStepVisualMeta,
  getTierLabel,
  type CardProgress,
} from "@/lib/cards";
import styles from "@/styles/cards.module.css";
import type { Recipe, RecipeVersion } from "@/lib/types";

export interface BrewTradingCardProps {
  recipe: Recipe;
  version?: RecipeVersion;
  cardNumber?: number;
  totalCards?: number;
  progress?: CardProgress;
  previewHolo?: boolean;
  flipped?: boolean;
  onFlippedChange?: (next: boolean) => void;
  size?: "grid" | "hero";
  imageSizes?: string;
}

const DEFAULT_PROGRESS: CardProgress = {
  brewCount: 0,
  bestRating: null,
  avgRating: null,
  lastTasteLabel: null,
  topNotes: [],
  tier: "base",
  isHolo: false,
  brewsToHolo: HOLO_UNLOCK_BREWS,
};

function BackCrestIcon() {
  return (
    <svg
      className={styles.backCrestSvg}
      viewBox="0 0 36 36"
      width="28"
      height="28"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle
        cx="18"
        cy="18"
        r="12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="2 2"
      />
      <ellipse
        cx="18"
        cy="18"
        rx="5.4"
        ry="7.8"
        transform="rotate(-18 18 18)"
        fill="currentColor"
      />
      <path
        d="M15.8 11.4 C19.4 15.6, 16.6 20.4, 20.2 24.6"
        stroke="#1b1410"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function ProfileMeter({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.meterCol}>
      <span className={styles.meterLabel}>{label}</span>
      <div className={styles.meterPips} aria-label={`${label} ${value} out of 5`}>
        {Array.from({ length: 5 }, (_, idx) => (
          <span
            key={idx}
            className={clsx(styles.meterPip, idx < value && styles.meterPipOn)}
          />
        ))}
      </div>
    </div>
  );
}

export function BrewTradingCard({
  recipe,
  version,
  cardNumber = 1,
  totalCards = 12,
  progress = DEFAULT_PROGRESS,
  previewHolo = false,
  flipped: controlledFlipped,
  onFlippedChange,
  size = "grid",
  imageSizes = "(max-width: 800px) 90vw, 320px",
}: BrewTradingCardProps) {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [isTilting, setIsTilting] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  const isFlipped = controlledFlipped ?? internalFlipped;

  const activeVersion = useMemo(
    () =>
      version ??
      recipe.versions.find((item) => item.id === recipe.activeVersionId) ??
      recipe.versions[0],
    [recipe, version],
  );

  const archetype = useMemo(
    () => getBrewerArchetype(recipe.brewer),
    [recipe.brewer],
  );

  const cupProfile = useMemo(
    () => getCupProfile(recipe.brewer),
    [recipe.brewer],
  );

  const effectiveTier =
    previewHolo && !progress.isHolo ? "holo" : progress.tier;
  const showHolo = effectiveTier === "holo" || effectiveTier === "gold-holo";
  const isGoldHolo = effectiveTier === "gold-holo";

  const paddedNum = String(cardNumber).padStart(2, "0");
  const paddedTotal = String(Math.max(totalCards, cardNumber)).padStart(2, "0");
  const medallionRatio = formatMedallionRatio(
    activeVersion.baseWaterGrams,
    activeVersion.baseDoseGrams,
  );
  const exactRatio = toRatioLabel(
    activeVersion.baseWaterGrams,
    activeVersion.baseDoseGrams,
  );
  const isCustomCard = Boolean(recipe.ownerId);

  const visibleSteps = activeVersion.steps.slice(0, 5);
  const remainingSteps = Math.max(0, activeVersion.steps.length - visibleSteps.length);

  const themeVars = {
    "--pennant-bg": archetype.pennantBg,
    "--pennant-ink": contrastInk(archetype.pennantBg),
    "--ribbon-bg": archetype.ribbonBg,
    "--ribbon-shadow": archetype.ribbonShadow,
    "--sun-inner": archetype.sunInner,
    "--sun-mid": archetype.sunMid,
    "--sun-outer": archetype.sunOuter,
  } as CSSProperties;

  function toggleFlip() {
    const next = !isFlipped;
    if (controlledFlipped === undefined) {
      setInternalFlipped(next);
    }
    onFlippedChange?.(next);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    if (!stage || !tilt) return;

    const rect = stage.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const maxTiltX = size === "hero" ? 13 : 10;
    const maxTiltY = size === "hero" ? 15 : 12;
    const rx = (0.5 - y) * maxTiltX;
    const ry = (x - 0.5) * maxTiltY;

    if (!isTilting) setIsTilting(true);
    tilt.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    tilt.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    stage.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    stage.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    stage.style.setProperty("--mx-n", x.toFixed(3));
    stage.style.setProperty("--my-n", y.toFixed(3));
    stage.style.setProperty("--glare-o", "1");
  }

  function handlePointerLeave() {
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    setIsTilting(false);
    if (tilt) {
      tilt.style.setProperty("--rx", "0deg");
      tilt.style.setProperty("--ry", "0deg");
    }
    if (stage) {
      stage.style.setProperty("--mx-n", "0.5");
      stage.style.setProperty("--my-n", "0.5");
      stage.style.setProperty("--glare-o", "0");
    }
  }

  const stampText =
    previewHolo && !progress.isHolo
      ? "Holo Preview ★"
      : progress.tier === "base"
        ? recipe.difficulty
        : getTierLabel(progress.tier, progress.brewCount);

  return (
    <div
      ref={stageRef}
      className={clsx(
        styles.stage,
        size === "hero" && styles.stageHero,
        isTilting && styles.isTilting,
      )}
      style={themeVars}
      data-flipped={isFlipped}
      data-tier={effectiveTier}
      data-holo={showHolo}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={toggleFlip}
      role="button"
      tabIndex={0}
      aria-pressed={isFlipped}
      aria-label={`${recipe.title} trading card. ${isFlipped ? "Showing card back" : "Showing card front"}. Press Enter or click to flip.`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleFlip();
        }
      }}
    >
      <div ref={tiltRef} className={styles.tiltShell}>
        <div className={styles.flipShell}>
          {/* ==================== FRONT FACE (SUNNY WAX-PACK) ==================== */}
          <section
            className={clsx(
              styles.cardFace,
              styles.cardFront,
              styles.waxFront,
              showHolo && styles.waxFrontHolo,
              isGoldHolo && styles.waxFrontGold,
            )}
          >
            <div className={styles.glare} aria-hidden="true" />
            {showHolo ? (
              <>
                <div
                  className={clsx(
                    styles.holoCardCoat,
                    isGoldHolo && styles.holoCardCoatGold,
                  )}
                  aria-hidden="true"
                />
                <div
                  className={clsx(
                    styles.holoShineBeam,
                    isGoldHolo && styles.holoShineBeamGold,
                  )}
                  aria-hidden="true"
                />
              </>
            ) : null}

            <div className={styles.waxInner}>
              <div className={styles.waxArt}>
                {showHolo ? (
                  <>
                    <div
                      className={clsx(
                        styles.holoLayer,
                        isGoldHolo && styles.holoLayerGold,
                      )}
                      aria-hidden="true"
                    />
                    <div className={styles.holoSparkles} aria-hidden="true" />
                  </>
                ) : null}

                <span className={styles.waxPennant}>{archetype.label}</span>

                <div className={styles.waxMedallion} aria-label={`Ratio ${medallionRatio}`}>
                  <small>Ratio</small>
                  <strong>{medallionRatio}</strong>
                </div>

                <div className={styles.waxArtImageWrap}>
                  <Image
                    src={recipe.coverImageUrl}
                    alt={recipe.title}
                    fill
                    sizes={imageSizes}
                    className={styles.waxArtImg}
                  />
                </div>
              </div>

              <div className={styles.waxRibbon}>
                {size === "grid" ? (
                  <h3 className={styles.waxTitle}>{recipe.title}</h3>
                ) : (
                  <div className={styles.waxTitle} aria-hidden="true">
                    {recipe.title}
                  </div>
                )}
                <span className={styles.waxSerial}>
                  #{paddedNum} / {paddedTotal}
                </span>
              </div>

              <div className={styles.waxFooter}>
                <div className={styles.waxStats}>
                  <div className={styles.waxStat}>
                    <span>Dose</span>
                    <strong>{activeVersion.baseDoseGrams}g</strong>
                  </div>
                  <div className={styles.waxStat}>
                    <span>Water</span>
                    <strong>{activeVersion.baseWaterGrams}g</strong>
                  </div>
                  <div className={styles.waxStat}>
                    <span>Time</span>
                    <strong>{recipe.brewTimeMin}:00</strong>
                  </div>
                  <div className={styles.waxStat}>
                    <span>Temp</span>
                    <strong>{activeVersion.targetTempC}°C</strong>
                  </div>
                </div>

                <div className={styles.waxColophon}>
                  <span className={styles.waxSeries}>
                    {isCustomCard ? "Studio · Custom" : "Brew League · S01"}
                  </span>
                  <span
                    className={clsx(
                      styles.waxStamp,
                      progress.tier === "stamped" && !previewHolo && styles.waxStampInked,
                      showHolo && styles.waxStampHolo,
                      isGoldHolo && styles.waxStampGold,
                    )}
                  >
                    {stampText}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== BACK FACE (UNIQUE ENGRAVED ESPRESSO & GOLD DECK BACK) ==================== */}
          <section
            className={clsx(
              styles.cardFace,
              styles.cardBack,
              styles.deckBack,
              showHolo && styles.deckBackHolo,
              isGoldHolo && styles.deckBackGold,
            )}
          >
            <div className={styles.glare} aria-hidden="true" />
            {showHolo ? (
              <div
                className={clsx(
                  styles.holoBackSheen,
                  isGoldHolo && styles.holoBackSheenGold,
                )}
                aria-hidden="true"
              />
            ) : null}

            <div className={styles.deckBackField}>
              {/* Four ornamental gold corner glyphs */}
              <span className={clsx(styles.cornerGlyph, styles.cornerTL)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerTR)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerBL)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerBR)} aria-hidden="true">✦</span>

              <div className={styles.deckBackFrame}>
                {/* 1. Engraved Brew League Emblem Header */}
                <header className={styles.deckEmblem}>
                  <div className={styles.deckCrest}>
                    <BackCrestIcon />
                    <div className={styles.deckCrestCopy}>
                      <span className={styles.deckKicker}>
                        BREW LEAGUE · NO. {paddedNum}
                      </span>
                      <div className={styles.deckBackTitle}>{recipe.title}</div>
                    </div>
                  </div>
                  <span
                    className={clsx(
                      styles.deckSeal,
                      showHolo && styles.deckSealHolo,
                      isGoldHolo && styles.deckSealGold,
                    )}
                  >
                    {isGoldHolo
                      ? "GOLD ★"
                      : showHolo
                        ? "HOLO ★"
                        : `${progress.brewCount}/${HOLO_UNLOCK_BREWS}`}
                  </span>
                </header>

                {/* 2. Secret Cup Profile Attribute Meters (Unique to Back!) */}
                <div className={styles.profileStrip}>
                  <ProfileMeter label="Clarity" value={cupProfile.clarity} />
                  <ProfileMeter label="Body" value={cupProfile.body} />
                  <ProfileMeter label="Bright" value={cupProfile.brightness} />
                </div>

                {/* 3. Pinned Vintage Roaster Ticket (Specs + Pour Rhythm + Cues) */}
                <div className={styles.brewTicket}>
                  <div className={styles.ticketSpecs}>
                    <span>{activeVersion.baseDoseGrams}g DOSE</span>
                    <span>·</span>
                    <span>{activeVersion.baseWaterGrams}g H2O</span>
                    <span>·</span>
                    <span>{exactRatio}</span>
                    <span>·</span>
                    <span>{activeVersion.grindLabel}</span>
                  </div>

                  <div className={styles.blueprintBar} aria-hidden="true">
                    {activeVersion.steps.map((step) => {
                      const meta = getStepVisualMeta(step);
                      return (
                        <span
                          key={step.id}
                          className={styles.blueprintSeg}
                          data-kind={meta.kind}
                          style={{ flexGrow: Math.max(1, step.durationSec ?? 25) }}
                          title={`${meta.tag}: ${step.instruction}`}
                        />
                      );
                    })}
                  </div>

                  <ol className={styles.playByPlay}>
                    {visibleSteps.map((step) => {
                      const meta = getStepVisualMeta(step);
                      return (
                        <li key={step.id} className={styles.playRow}>
                          <span className={styles.playTag} data-kind={meta.kind}>
                            {meta.tag}
                          </span>
                          <span className={styles.playText}>{step.instruction}</span>
                          {typeof step.targetWaterGrams === "number" ||
                          typeof step.durationSec === "number" ? (
                            <span className={styles.playMetric}>
                              {typeof step.targetWaterGrams === "number"
                                ? `${step.targetWaterGrams}g`
                                : ""}
                              {typeof step.targetWaterGrams === "number" &&
                              typeof step.durationSec === "number"
                                ? " · "
                                : ""}
                              {typeof step.durationSec === "number"
                                ? formatSeconds(step.durationSec)
                                : ""}
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                  {remainingSteps > 0 ? (
                    <p className={styles.moreStepsNote}>
                      +{remainingSteps} more {remainingSteps === 1 ? "step" : "steps"} in full timeline
                    </p>
                  ) : null}

                  {activeVersion.equipment.length > 0 ? (
                    <div className={styles.ticketGear}>
                      <strong>GEAR:</strong> {activeVersion.equipment.slice(0, 4).join(" · ")}
                    </div>
                  ) : null}

                  <p className={styles.ticketQuote}>“{recipe.quote}”</p>
                </div>

                {/* 4. Embossed Holo Unlock Wax-Seal Bar */}
                <footer className={styles.unlockVault}>
                  <div className={styles.unlockSeals} aria-label={
                    progress.isHolo
                      ? "Holo finish unlocked"
                      : `${progress.brewCount} of ${HOLO_UNLOCK_BREWS} brews to unlock holo`
                  }>
                    {Array.from({ length: HOLO_UNLOCK_BREWS }, (_, idx) => {
                      const earned = idx < progress.brewCount;
                      return (
                        <span
                          key={idx}
                          className={clsx(
                            styles.waxSealDot,
                            earned && styles.waxSealEarned,
                            showHolo && styles.waxSealHolo,
                          )}
                        >
                          {showHolo ? "★" : earned ? "✓" : idx + 1}
                        </span>
                      );
                    })}
                  </div>

                  <div className={styles.unlockCopy}>
                    {progress.brewCount > 0 ? (
                      <>
                        <strong>
                          {progress.brewCount}{" "}
                          {progress.brewCount === 1 ? "Brew" : "Brews"}
                          {progress.bestRating ? ` · ${progress.bestRating}★` : ""}
                          {progress.lastTasteLabel ? ` · ${progress.lastTasteLabel}` : ""}
                        </strong>
                        {progress.topNotes.length > 0 ? (
                          <div className={styles.backNotesRow}>
                            {progress.topNotes.map((note) => (
                              <span
                                key={note}
                                className={styles.backNoteDot}
                                style={noteChipStyle(note)}
                              >
                                {note}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span>
                            {progress.isHolo
                              ? "Holo Foil unlocked on this card"
                              : `${progress.brewsToHolo} more to unlock Holo Foil`}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <strong>Holo Vault Locked</strong>
                        <span>
                          Brew &amp; log {HOLO_UNLOCK_BREWS}× to unlock Holo Foil
                        </span>
                      </>
                    )}
                  </div>
                </footer>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
