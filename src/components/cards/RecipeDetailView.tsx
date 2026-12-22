"use client";

import { errorMessage } from "@/lib/errors";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useAuthState } from "@/components/auth/useAuthState";
import {
  createOrGetShareLink,
  getRecipeBySlug,
  remixRecipe,
  publishRecipe,
} from "@/lib/repository";
import { listBrewLogs, type BrewLogEntry } from "@/lib/brewLog";
import {
  HOLO_UNLOCK_BREWS,
  summarizeCardProgress,
} from "@/lib/cards";
import { formatSeconds } from "@/lib/brew/format";
import { buildRecipeShareUrl, shareOrCopy } from "@/lib/share";
import { BrewTradingCard } from "@/components/cards/BrewTradingCard";
import styles from "@/styles/cards.module.css";
import shell from "@/styles/shell.module.css";
import type { Recipe } from "@/lib/types";

interface RecipeDetailViewProps {
  slug: string;
}

export function RecipeDetailView({ slug }: RecipeDetailViewProps) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuthState();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFlipped, setIsFlipped] = useState(false);
  const [previewHolo, setPreviewHolo] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let ignore = false;
    void getRecipeBySlug(slug).then((data) => {
      if (ignore) return;
      setRecipe(data);
      setIsLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [slug]);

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

  const activeVersion = useMemo(
    () =>
      recipe?.versions.find((version) => version.id === recipe.activeVersionId) ??
      recipe?.versions[0],
    [recipe],
  );

  const progress = useMemo(
    () => (recipe ? summarizeCardProgress(recipe, logs) : undefined),
    [logs, recipe],
  );

  async function handleRemix() {
    if (!recipe || !user) {
      setMessage("Sign in to remix this recipe into your studio.");
      return;
    }

    try {
      const remixed = await remixRecipe(recipe, user.id);
      router.push(`/studio/${remixed.id}/edit`);
    } catch (error) {
      setMessage(`Remix failed: ${errorMessage(error)}`);
    }
  }

  async function handleShare() {
    if (!recipe) return;

    const isOwner = Boolean(user && recipe.ownerId === user.id);
    const isSeed = recipe.id.startsWith("seed-") || !recipe.ownerId;

    let token: string | null = null;
    if (isOwner && user) {
      const published = await publishRecipe(recipe.id, user.id);
      if (!published) {
        setMessage("Publishing failed.");
        return;
      }
      setRecipe(published);
      const link = await createOrGetShareLink(published.id, user.id);
      if (!link) {
        setMessage("Share link creation failed.");
        return;
      }
      token = link.token;
    }

    const url = buildRecipeShareUrl(window.location.origin, {
      slug: recipe.slug,
      token,
      isSeed: isSeed && !token,
    });
    setShareUrl(url);
    const result = await shareOrCopy(
      url,
      recipe.title,
      `Brew ${recipe.title} on Coffee Brew Lab`,
    );
    setMessage(
      result === "shared"
        ? "Shared!"
        : result === "copied"
          ? "Share URL copied to clipboard."
          : "Share URL ready.",
    );
  }

  if (isLoading) {
    return <p>Loading recipe card...</p>;
  }

  if (!recipe || !activeVersion) {
    return <p>Recipe not found.</p>;
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <h1 className={shell.pageTitle}>Recipe Card</h1>
        <p className={shell.pageSubtitle}>
          Click the card to inspect its box-score back, then launch a guided brew session with live pour and timer checkpoints.
        </p>
      </div>

      <div className={`${shell.sectionGap} ${styles.hero}`}>
        <div className={styles.heroStageCol}>
          <BrewTradingCard
            recipe={recipe}
            version={activeVersion}
            progress={progress}
            previewHolo={previewHolo}
            flipped={isFlipped}
            onFlippedChange={setIsFlipped}
            size="hero"
            imageSizes="(max-width: 900px) 90vw, 360px"
          />

          <article className={styles.heroActionsCard}>
            <h2>{recipe.title}</h2>
            <p className={styles.quote}>{recipe.quote}</p>

            {progress ? (
              <div
                className={clsx(
                  styles.holoBanner,
                  progress.isHolo && styles.holoBannerUnlocked,
                )}
              >
                <span>
                  {progress.tier === "gold-holo" ? (
                    <>
                      <strong>Gold Holo Unlocked ★</strong> ({progress.brewCount} brews logged)
                    </>
                  ) : progress.isHolo ? (
                    <>
                      <strong>Holo Foil Unlocked ★</strong> ({progress.brewCount} brews logged)
                    </>
                  ) : (
                    <>
                      <strong>
                        {progress.brewCount}/{HOLO_UNLOCK_BREWS} brews
                      </strong>{" "}
                      toward Holo Foil
                    </>
                  )}
                </span>
                {!progress.isHolo ? (
                  <button
                    type="button"
                    className={clsx(styles.toggleChip, styles.toggleChipHolo)}
                    data-active={previewHolo}
                    onClick={() => setPreviewHolo((prev) => !prev)}
                  >
                    {previewHolo ? "Previewing ★" : "Preview Holo"}
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className={styles.cardActions}>
              <Link className={styles.actionPrimary} href={`/brew/${recipe.slug}`}>
                Start Guided Brew
              </Link>
              <button
                className={styles.actionGhost}
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
              >
                {isFlipped ? "Show Front ↺" : "Flip Card Back ↻"}
              </button>
              <button
                className={styles.actionGhost}
                data-testid="detail-remix-button"
                type="button"
                onClick={handleRemix}
              >
                Remix Card
              </button>
              <button
                className={styles.actionSubtle}
                data-testid="detail-publish-share-button"
                type="button"
                onClick={() => void handleShare()}
              >
                {recipe.ownerId && user?.id === recipe.ownerId
                  ? "Publish + Share"
                  : "Share Card"}
              </button>
            </div>

            {message ? (
              <p data-testid="detail-message" className={styles.statusMessage}>
                {message}
              </p>
            ) : null}
            {shareUrl ? (
              <p data-testid="detail-share-url" className={styles.statusShare}>
                {shareUrl}
              </p>
            ) : null}
          </article>
        </div>

        <article className={shell.panel}>
          <h2>Step Timeline</h2>
          <div className={styles.timeline}>
            {activeVersion.steps.map((step, index) => (
              <div key={step.id} className={styles.timelineItem}>
                <h4>
                  {index + 1}. {step.type.toUpperCase()}
                </h4>
                <p>{step.instruction}</p>
                <div className={styles.statRow}>
                  {typeof step.targetWaterGrams === "number" ? (
                    <span className={styles.stat}>{step.targetWaterGrams}g target</span>
                  ) : null}
                  {typeof step.durationSec === "number" ? (
                    <span className={styles.stat}>{formatSeconds(step.durationSec)}</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
