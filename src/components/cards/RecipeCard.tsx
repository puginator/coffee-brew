"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BrewTradingCard } from "@/components/cards/BrewTradingCard";
import type { CardProgress } from "@/lib/cards";
import styles from "@/styles/cards.module.css";
import type { Recipe } from "@/lib/types";

interface RecipeCardProps {
  recipe: Recipe;
  index: number;
  totalCards?: number;
  progress?: CardProgress;
  previewHolo?: boolean;
  forceFlipped?: boolean | null;
}

export function RecipeCard({
  recipe,
  index,
  totalCards = 12,
  progress,
  previewHolo = false,
  forceFlipped = null,
}: RecipeCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    if (forceFlipped !== null) {
      setIsFlipped(forceFlipped);
    }
  }, [forceFlipped]);

  return (
    <motion.article
      className={styles.cardSlot}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.04, duration: 0.34, ease: "easeOut" }}
    >
      <BrewTradingCard
        recipe={recipe}
        cardNumber={index + 1}
        totalCards={totalCards}
        progress={progress}
        previewHolo={previewHolo}
        flipped={isFlipped}
        onFlippedChange={setIsFlipped}
      />

      <div className={styles.cardDock}>
        <Link className={styles.actionPrimary} href={`/brew/${recipe.slug}`}>
          Brew
        </Link>
        <Link className={styles.actionGhost} href={`/recipes/${recipe.slug}`}>
          Inspect
        </Link>
        <button
          className={styles.actionSubtle}
          type="button"
          onClick={() => setIsFlipped((prev) => !prev)}
          aria-label={isFlipped ? `Show front of ${recipe.title}` : `Flip ${recipe.title} to back`}
        >
          {isFlipped ? "Front ↺" : "Back ↻"}
        </button>
      </div>
    </motion.article>
  );
}
