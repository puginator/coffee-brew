"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import clsx from "clsx";
import { contrastInk, noteChipStyle } from "@/lib/brewLog";
import {
  ORIGIN_CARDS,
  PROCESS_CARDS,
  VARIETAL_CARDS,
  VARIANT_META,
  VARIANT_THRESHOLDS,
  type CollectibleCard,
  type CollectibleKind,
  type CollectibleProgress,
  type CollectibleVariantTier,
} from "@/lib/collectibles";
import styles from "@/styles/cards.module.css";

function deckSize(kind: CollectibleKind): number {
  if (kind === "origin") return ORIGIN_CARDS.length;
  if (kind === "process") return PROCESS_CARDS.length;
  return VARIETAL_CARDS.length;
}

function serialPrefix(kind: CollectibleKind): string {
  if (kind === "origin") return "O";
  if (kind === "process") return "P";
  return "V";
}

function pennantLabel(card: CollectibleCard): string {
  if (card.kind === "origin") return `${card.flag} ${card.regionLabel}`;
  if (card.kind === "process") return card.categoryLabel;
  return card.lineageLabel;
}

function medallionLabel(card: CollectibleCard): { small: string; strong: string } {
  if (card.kind === "origin") {
    return { small: "Elev", strong: card.elevation.split("–")[0] };
  }
  if (card.kind === "process") {
    return { small: "Style", strong: card.clarityBadge.split(" ")[0] };
  }
  return { small: "Trait", strong: card.rarityBadge.split(" ")[0] };
}

function seriesLabel(kind: CollectibleKind): string {
  if (kind === "origin") return "Origin Atlas · S01";
  if (kind === "process") return "Process Lab · S01";
  return "Varietal Lab · S01";
}

function deckKicker(kind: CollectibleKind, paddedNum: string): string {
  if (kind === "origin") return `ORIGIN ATLAS · NO. ${paddedNum}`;
  if (kind === "process") return `PROCESS LAB · NO. ${paddedNum}`;
  return `VARIETAL LAB · NO. ${paddedNum}`;
}

export interface CollectibleTradingCardProps {
  card: CollectibleCard;
  progress?: CollectibleProgress;
  previewVariant?: CollectibleVariantTier | null;
  flipped?: boolean;
  onFlippedChange?: (next: boolean) => void;
  size?: "grid" | "hero";
  imageSizes?: string;
}

const DEFAULT_PROGRESS: CollectibleProgress = {
  brewCount: 0,
  bestRating: null,
  avgRating: null,
  lastTasteLabel: null,
  loggedNotes: [],
  brewersUsed: [],
  tier: "uncharted",
  nextTier: "first-press",
  brewsToNextTier: 1,
  isUnlocked: false,
  isFoil: false,
  isHolo: false,
  isGold: false,
};

const MILESTONES: Array<{
  tier: CollectibleVariantTier;
  count: number;
  short: string;
}> = [
  { tier: "first-press", count: VARIANT_THRESHOLDS.firstPress, short: "1×" },
  { tier: "reserve", count: VARIANT_THRESHOLDS.reserve, short: "3×" },
  { tier: "holo", count: VARIANT_THRESHOLDS.holo, short: "5×" },
  { tier: "mythic-gold", count: VARIANT_THRESHOLDS.mythicGold, short: "10×" },
];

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

function CrestIcon({ kind }: { kind: CollectibleKind }) {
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
      {kind === "origin" ? (
        <>
          <circle cx="18" cy="18" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <ellipse cx="18" cy="18" rx="3.5" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <line x1="10.5" y1="18" x2="25.5" y2="18" stroke="currentColor" strokeWidth="1.2" />
        </>
      ) : kind === "process" ? (
        <>
          <path
            d="M18 10 C22 15, 24 19, 18 25 C12 19, 14 15, 18 10 Z"
            fill="currentColor"
          />
          <circle cx="18" cy="19.5" r="2.2" fill="#1b1410" />
        </>
      ) : (
        <>
          <path
            d="M18 9 L20.5 15.2 L27 16 L22.2 20.4 L23.5 27 L18 23.8 L12.5 27 L13.8 20.4 L9 16 L15.5 15.2 Z"
            fill="currentColor"
          />
        </>
      )}
    </svg>
  );
}

export function CollectibleTradingCard({
  card,
  progress = DEFAULT_PROGRESS,
  previewVariant = null,
  flipped: controlledFlipped,
  onFlippedChange,
  size = "grid",
  imageSizes = "(max-width: 800px) 90vw, 320px",
}: CollectibleTradingCardProps) {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [isTilting, setIsTilting] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  const isFlipped = controlledFlipped ?? internalFlipped;

  const effectiveTier: CollectibleVariantTier = previewVariant ?? progress.tier;
  const isUncharted = effectiveTier === "uncharted";
  const isReserve = effectiveTier === "reserve";
  const isHolo = effectiveTier === "holo";
  const isGold = effectiveTier === "mythic-gold";
  const showHoloEffects = isHolo || isGold;
  const variantMeta = VARIANT_META[effectiveTier];

  const totalInSet = deckSize(card.kind);
  const prefix = serialPrefix(card.kind);
  const paddedNum = String(card.cardNumber).padStart(2, "0");
  const paddedTotal = String(totalInSet).padStart(2, "0");
  const medallion = medallionLabel(card);

  const themeVars = {
    "--pennant-bg": card.palette.pennantBg,
    "--pennant-ink": contrastInk(card.palette.pennantBg),
    "--ribbon-bg": card.palette.ribbonBg,
    "--ribbon-shadow": card.palette.ribbonShadow,
    "--sun-inner": card.palette.sunInner,
    "--sun-mid": card.palette.sunMid,
    "--sun-outer": card.palette.sunOuter,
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

  const stampLabel = previewVariant
    ? `${variantMeta.shortLabel} (Preview)`
    : isUncharted
      ? "Uncharted"
      : `${variantMeta.shortLabel} · ×${progress.brewCount}`;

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
      data-holo={showHoloEffects}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={toggleFlip}
      role="button"
      tabIndex={0}
      aria-pressed={isFlipped}
      aria-label={`${card.name} ${card.kind} card (${variantMeta.label}). ${isFlipped ? "Showing card back" : "Showing card front"}. Press Enter or click to flip.`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleFlip();
        }
      }}
    >
      <div ref={tiltRef} className={styles.tiltShell}>
        <div className={styles.flipShell}>
          {/* ==================== FRONT FACE ==================== */}
          <section
            className={clsx(
              styles.cardFace,
              styles.cardFront,
              styles.waxFront,
              isUncharted && styles.waxFrontUncharted,
              isReserve && styles.waxFrontReserve,
              showHoloEffects && styles.waxFrontHolo,
              isGold && styles.waxFrontGold,
            )}
          >
            <div className={styles.glare} aria-hidden="true" />
            {isReserve ? (
              <div className={styles.reserveFoilCoat} aria-hidden="true" />
            ) : null}
            {showHoloEffects ? (
              <>
                <div
                  className={clsx(
                    styles.holoCardCoat,
                    isGold && styles.holoCardCoatGold,
                  )}
                  aria-hidden="true"
                />
                <div
                  className={clsx(
                    styles.holoShineBeam,
                    isGold && styles.holoShineBeamGold,
                  )}
                  aria-hidden="true"
                />
              </>
            ) : null}

            <div className={styles.waxInner}>
              <div
                className={clsx(
                  styles.waxArt,
                  isUncharted && styles.waxArtUncharted,
                )}
              >
                {showHoloEffects ? (
                  <>
                    <div
                      className={clsx(
                        styles.holoLayer,
                        isGold && styles.holoLayerGold,
                      )}
                      aria-hidden="true"
                    />
                    <div className={styles.holoSparkles} aria-hidden="true" />
                  </>
                ) : null}

                <span className={styles.waxPennant}>{pennantLabel(card)}</span>

                <div
                  className={clsx(
                    styles.waxMedallion,
                    medallion.strong.length >= 7 && styles.waxMedallionLong,
                  )}
                >
                  <small>{medallion.small}</small>
                  <strong>{medallion.strong}</strong>
                </div>

                <div className={styles.waxArtImageWrap}>
                  <Image
                    src={card.imageUrl}
                    alt={`${card.name} coffee illustration`}
                    fill
                    sizes={imageSizes}
                    className={clsx(
                      styles.waxArtImg,
                      isUncharted && styles.waxArtImgUncharted,
                    )}
                  />
                </div>

                {isUncharted ? (
                  <span className={styles.unchartedRibbon}>
                    Brew to Collect
                  </span>
                ) : null}
              </div>

              <div className={styles.waxRibbon}>
                {size === "grid" ? (
                  <h3 className={styles.waxTitle}>{card.name}</h3>
                ) : (
                  <div className={styles.waxTitle} aria-hidden="true">
                    {card.name}
                  </div>
                )}
                <span className={styles.waxSerial}>
                  #{prefix}
                  {paddedNum} / {paddedTotal}
                </span>
              </div>

              <div className={styles.waxFooter}>
                <div className={styles.collectibleNoteStrip}>
                  {card.tastingNotes.slice(0, 3).map((note) => (
                    <span
                      key={note}
                      className={styles.collectibleNotePill}
                      style={noteChipStyle(note)}
                    >
                      {note}
                    </span>
                  ))}
                </div>

                <div className={styles.collectibleMetaRow}>
                  {card.kind === "origin" ? (
                    <>
                      <span>{card.subtitle}</span>
                      <span>·</span>
                      <span>{card.varietals}</span>
                    </>
                  ) : card.kind === "process" ? (
                    <>
                      <span>{card.fermentation}</span>
                      <span>·</span>
                      <span>{card.dryingTime}</span>
                    </>
                  ) : (
                    <>
                      <span>{card.plantHabit}</span>
                      <span>·</span>
                      <span>{card.famousFor}</span>
                    </>
                  )}
                </div>

                <div className={styles.waxColophon}>
                  <span className={styles.waxSeries}>{seriesLabel(card.kind)}</span>
                  <span
                    className={clsx(
                      styles.waxStamp,
                      effectiveTier === "first-press" && styles.waxStampInked,
                      isReserve && styles.waxStampReserve,
                      isHolo && styles.waxStampHolo,
                      isGold && styles.waxStampGold,
                    )}
                  >
                    {stampLabel}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== BACK FACE ==================== */}
          <section
            className={clsx(
              styles.cardFace,
              styles.cardBack,
              styles.deckBack,
              isReserve && styles.deckBackReserve,
              showHoloEffects && styles.deckBackHolo,
              isGold && styles.deckBackGold,
            )}
          >
            <div className={styles.glare} aria-hidden="true" />
            {showHoloEffects ? (
              <div
                className={clsx(
                  styles.holoBackSheen,
                  isGold && styles.holoBackSheenGold,
                )}
                aria-hidden="true"
              />
            ) : null}

            <div className={styles.deckBackField}>
              <span className={clsx(styles.cornerGlyph, styles.cornerTL)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerTR)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerBL)} aria-hidden="true">✦</span>
              <span className={clsx(styles.cornerGlyph, styles.cornerBR)} aria-hidden="true">✦</span>

              <div className={styles.deckBackFrame}>
                <header className={styles.deckEmblem}>
                  <div className={styles.deckCrest}>
                    <CrestIcon kind={card.kind} />
                    <div className={styles.deckCrestCopy}>
                      <span className={styles.deckKicker}>
                        {deckKicker(card.kind, paddedNum)}
                      </span>
                      <div className={styles.deckBackTitle}>{card.name}</div>
                    </div>
                  </div>
                  <span
                    className={clsx(
                      styles.deckSeal,
                      isReserve && styles.deckSealReserve,
                      isHolo && styles.deckSealHolo,
                      isGold && styles.deckSealGold,
                    )}
                  >
                    {variantMeta.badge}
                  </span>
                </header>

                <div className={styles.profileStrip}>
                  <ProfileMeter label="Acidity" value={card.cupProfile.acidity} />
                  <ProfileMeter label="Sweet" value={card.cupProfile.sweetness} />
                  <ProfileMeter label="Body" value={card.cupProfile.body} />
                </div>

                <div className={styles.brewTicket}>
                  <div className={styles.ticketSpecs}>
                    {card.kind === "origin" ? (
                      <>
                        <span>{card.elevation}</span>
                        <span>·</span>
                        <span>{card.harvestWindow}</span>
                        <span>·</span>
                        <span>{card.varietals}</span>
                      </>
                    ) : card.kind === "process" ? (
                      <>
                        <span>{card.fermentation}</span>
                        <span>·</span>
                        <span>{card.dryingTime}</span>
                        <span>·</span>
                        <span>{card.clarityBadge}</span>
                      </>
                    ) : (
                      <>
                        <span>{card.lineageLabel}</span>
                        <span>·</span>
                        <span>{card.plantHabit}</span>
                        <span>·</span>
                        <span>{card.rarityBadge}</span>
                      </>
                    )}
                  </div>

                  <div className={styles.ticketNoteBlock}>
                    <span className={styles.ticketSubLabel}>
                      SIGNATURE TASTING NOTES
                    </span>
                    <div className={styles.backNotesRow}>
                      {card.tastingNotes.map((note) => (
                        <span
                          key={note}
                          className={styles.backNoteDot}
                          style={noteChipStyle(note)}
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={styles.ticketNoteBlock}>
                    <span className={styles.ticketSubLabel}>
                      YOUR BREWED NOTES
                    </span>
                    {progress.loggedNotes.length > 0 ? (
                      <div className={styles.backNotesRow}>
                        {progress.loggedNotes.map((note) => (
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
                      <p className={styles.ticketEmptyNote}>
                        Log a brew with {card.name} to stamp your personal tasting notes here.
                      </p>
                    )}
                  </div>

                  <div className={styles.ticketGear}>
                    <strong>DIAL-IN:</strong> {card.brewTip}
                  </div>

                  <p className={styles.ticketQuote}>“{card.story}”</p>
                </div>

                <footer className={styles.unlockVault}>
                  <div
                    className={styles.unlockSeals}
                    aria-label={`${progress.brewCount} brews logged for ${card.name}`}
                  >
                    {MILESTONES.map((milestone) => {
                      const reached =
                        progress.brewCount >= milestone.count ||
                        (milestone.tier === "mythic-gold" && progress.isGold);
                      return (
                        <span
                          key={milestone.tier}
                          className={clsx(
                            styles.waxSealDot,
                            reached && styles.waxSealEarned,
                            reached &&
                              (milestone.tier === "holo" ||
                                milestone.tier === "mythic-gold") &&
                              styles.waxSealHolo,
                          )}
                          title={VARIANT_META[milestone.tier].unlockRule}
                        >
                          {reached ? "★" : milestone.short}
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
                        </strong>
                        <span>
                          {progress.nextTier
                            ? `${progress.brewsToNextTier} more to unlock ${VARIANT_META[progress.nextTier].label}`
                            : "Mythic Gold variant mastered ✦"}
                        </span>
                      </>
                    ) : (
                      <>
                        <strong>Variant Vault Locked</strong>
                        <span>Brew 1× First Press · 3× Reserve · 5× Holo · 10× Gold</span>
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
