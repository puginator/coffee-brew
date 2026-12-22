"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  VARIANT_META,
  VARIANT_ORDER,
  getCollectibleCard,
  type CollectibleVariantTier,
} from "@/lib/collectibles";
import { noteChipStyle } from "@/lib/brewLog";
import { buildCollectibleShareUrl, shareOrCopy } from "@/lib/share";
import { CollectibleTradingCard } from "@/components/cards/CollectibleTradingCard";
import cards from "@/styles/cards.module.css";
import shell from "@/styles/shell.module.css";

interface SharedCollectibleViewProps {
  cardId: string;
  variantPreview?: string;
}

function parseVariant(value?: string): CollectibleVariantTier | null {
  if (!value) return null;
  return VARIANT_ORDER.includes(value as CollectibleVariantTier)
    ? (value as CollectibleVariantTier)
    : null;
}

export function SharedCollectibleView({
  cardId,
  variantPreview,
}: SharedCollectibleViewProps) {
  const card = getCollectibleCard(cardId);
  const initialVariant = parseVariant(variantPreview) ?? "first-press";
  const [previewVariant, setPreviewVariant] =
    useState<CollectibleVariantTier>(initialVariant);
  const [isFlipped, setIsFlipped] = useState(false);
  const [message, setMessage] = useState("");

  const kindLabel = useMemo(() => {
    if (!card) return "";
    if (card.kind === "origin") return "Origin Atlas";
    if (card.kind === "process") return "Process Lab";
    return "Varietal Lab";
  }, [card]);

  async function handleShare() {
    if (!card) return;
    const url = buildCollectibleShareUrl(
      window.location.origin,
      card.id,
      previewVariant,
    );
    const result = await shareOrCopy(
      url,
      `${card.name} collectible card`,
      `Check out the ${card.name} coffee collectible from Coffee Brew Lab`,
    );
    setMessage(
      result === "shared"
        ? "Shared!"
        : result === "copied"
          ? "Link copied to clipboard."
          : url,
    );
  }

  if (!card) {
    return (
      <section className={shell.panel}>
        <h1>Card not found</h1>
        <p>That collectible id is not in the current deck.</p>
        <Link href="/collection" className={cards.actionPrimary}>
          Browse Collection
        </Link>
      </section>
    );
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <h1 className={shell.pageTitle}>Shared Collectible Card</h1>
        <p className={shell.pageSubtitle}>
          Public showcase from the {kindLabel}. Flip the card, preview variants, then open
          Collection to stamp it into your own atlas.
        </p>
        <div className={shell.chipRow}>
          <span className={shell.chip}>{kindLabel}</span>
          <span className={shell.chip}>{card.subtitle}</span>
          <span className={shell.chip}>
            {VARIANT_META[previewVariant].label}
          </span>
        </div>
      </div>

      <div className={`${shell.sectionGap} ${cards.hero}`}>
        <div className={cards.heroStageCol}>
          <CollectibleTradingCard
            card={card}
            previewVariant={previewVariant}
            flipped={isFlipped}
            onFlippedChange={setIsFlipped}
            size="hero"
            imageSizes="(max-width: 900px) 90vw, 360px"
          />

          <article className={cards.heroActionsCard}>
            <h2>{card.name}</h2>
            <p className={cards.quote}>{card.story}</p>

            <div className={cards.variantBar} aria-label="Preview card variants">
              <span className={cards.variantBarLabel}>Variant View:</span>
              {VARIANT_ORDER.filter((tier) => tier !== "uncharted").map(
                (tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={cards.variantChip}
                    data-active={previewVariant === tier}
                    onClick={() => setPreviewVariant(tier)}
                  >
                    {VARIANT_META[tier].shortLabel}
                  </button>
                ),
              )}
            </div>

            <div className={cards.cardActions}>
              <Link className={cards.actionPrimary} href="/collection">
                Open Collection
              </Link>
              <button
                className={cards.actionGhost}
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
              >
                {isFlipped ? "Show Front ↺" : "Flip Card Back ↻"}
              </button>
              <button
                className={cards.actionGhost}
                type="button"
                onClick={() => void handleShare()}
              >
                Share Link
              </button>
            </div>

            {message ? (
              <p className={cards.statusMessage}>{message}</p>
            ) : null}
          </article>
        </div>

        <article className={shell.panel}>
          <h2>Cup Profile</h2>
          <p>
            Acidity {card.cupProfile.acidity}/5 · Sweetness {card.cupProfile.sweetness}/5 · Body{" "}
            {card.cupProfile.body}/5
          </p>
          <p>
            <strong>Dial-in:</strong> {card.brewTip}
          </p>
          <div className={cards.collectibleNoteStrip}>
            {card.tastingNotes.map((note) => (
              <span
                key={note}
                className={cards.collectibleNotePill}
                style={noteChipStyle(note)}
              >
                {note}
              </span>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
