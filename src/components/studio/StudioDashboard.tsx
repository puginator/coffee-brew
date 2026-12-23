"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AuthGate } from "@/components/auth/AuthGate";
import { useAuthState } from "@/components/auth/useAuthState";
import {
  createOrGetShareLink,
  deleteRecipe,
  listRecipesByOwner,
  publishRecipe,
  revokeShareLinks,
  unpublishRecipe,
} from "@/lib/repository";
import { contrastInk } from "@/lib/brewLog";
import { getBrewerArchetype } from "@/lib/cards";
import { errorMessage } from "@/lib/errors";
import shell from "@/styles/shell.module.css";
import studio from "@/styles/studio.module.css";
import type { Recipe } from "@/lib/types";

export function StudioDashboard() {
  const { user, isLoading } = useAuthState();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let ignore = false;

    void listRecipesByOwner(user.id).then((items) => {
      if (ignore) return;
      setRecipes(items);
      setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [isLoading, user]);

  async function handleUnpublish(recipe: Recipe, ownerId: string) {
    try {
      await unpublishRecipe(recipe.id, ownerId);
      setRecipes((current) =>
        current.map((item) =>
          item.id === recipe.id ? { ...item, isPublic: false } : item,
        ),
      );
      setMessage(
        `${recipe.title} is out of the public library. Share links still work until you revoke them.`,
      );
    } catch (error) {
      setMessage(`Not unpublished: ${errorMessage(error)}`);
    }
  }

  async function handleDelete(recipe: Recipe, ownerId: string) {
    if (
      !window.confirm(
        `Delete ${recipe.title}? Its share links stop working. Brews you logged stay in your log.`,
      )
    )
      return;
    try {
      await deleteRecipe(recipe.id, ownerId);
      setRecipes((current) => current.filter((item) => item.id !== recipe.id));
      setMessage(`${recipe.title} deleted.`);
    } catch (error) {
      setMessage(`Not deleted: ${errorMessage(error)}`);
    }
  }

  if (loading) {
    return <p>Loading studio...</p>;
  }

  if (!user) {
    return (
      <AuthGate
        title="Sign in to manage your brew cards"
        subtitle="Create drafts, publish share links, and remix recipes into your own profile."
      />
    );
  }

  return (
    <section>
      <div className={shell.introPanel}>
        <h1 className={shell.pageTitle}>My Recipe Studio</h1>
        <p className={shell.pageSubtitle}>
          Press your own custom brew cards, preview them live, and mint share links for anyone to brew from.
        </p>
      </div>
      <div className={`${shell.sectionGap} ${studio.toolbar}`}>
        <Link
          data-testid="create-new-card-link"
          className={studio.toolbarPrimary}
          href="/studio/new"
        >
          ✦ Create New Card
        </Link>
      </div>
      {message ? (
        <p data-testid="studio-message" className={studio.statusMessage}>
          {message}
        </p>
      ) : null}

      <div className={studio.dashGrid}>
        {recipes.map((recipe) => {
          const activeVersion =
            recipe.versions.find((v) => v.id === recipe.activeVersionId) ??
            recipe.versions[0];
          const archetype = getBrewerArchetype(recipe.brewer);

          return (
            <article
              key={recipe.id}
              className={studio.dashCard}
              data-testid={`studio-recipe-${recipe.id}`}
            >
              <div className={studio.dashTop}>
                <div
                  className={studio.dashThumb}
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${archetype.sunInner}, ${archetype.sunMid})`,
                  }}
                >
                  <Image
                    src={recipe.coverImageUrl}
                    alt={recipe.title}
                    fill
                    sizes="80px"
                    className={studio.dashThumbImg}
                  />
                </div>
                <div className={studio.dashMeta}>
                  <div className={studio.dashBadges}>
                    <span
                      className={studio.dashArchetype}
                      style={{
                        background: archetype.pennantBg,
                        color: contrastInk(archetype.pennantBg),
                      }}
                    >
                      {archetype.label}
                    </span>
                    <span
                      className={
                        recipe.isPublic
                          ? studio.statusPublished
                          : studio.statusDraft
                      }
                    >
                      {recipe.isPublic ? "Published" : "Draft"}
                    </span>
                  </div>
                  <h3>{recipe.title}</h3>
                  <p className={studio.dashSpecs}>
                    {activeVersion.baseDoseGrams}g dose ·{" "}
                    {activeVersion.baseWaterGrams}g water · {recipe.brewTimeMin}m
                    {" · "}
                    {activeVersion.steps.length} steps
                  </p>
                </div>
              </div>

              <p className={studio.dashDesc}>{recipe.description}</p>

              <div className={studio.toolbar}>
                <Link
                  className={studio.toolbarGhost}
                  href={`/studio/${recipe.id}/edit`}
                >
                  Edit
                </Link>
                <Link
                  className={studio.toolbarGhost}
                  href={`/brew/${recipe.slug}`}
                >
                  Test Brew
                </Link>
                <button
                  data-testid={`publish-share-${recipe.id}`}
                  className={studio.toolbarPrimary}
                  type="button"
                  onClick={async () => {
                    const published = await publishRecipe(recipe.id, user.id);
                    if (!published) {
                      setMessage("Publish failed.");
                      return;
                    }

                    const link = await createOrGetShareLink(recipe.id, user.id);
                    if (!link) {
                      setMessage("Published, but no share link was created.");
                      return;
                    }

                    const url = `${window.location.origin}/share/${link.token}`;
                    try {
                      await navigator.clipboard.writeText(url);
                      setMessage(`Share URL copied: ${url}`);
                    } catch {
                      setMessage(`Share URL: ${url}`);
                    }

                    const updated = await listRecipesByOwner(user.id);
                    setRecipes(updated);
                  }}
                >
                  Publish + Share
                </button>
                <button
                  data-testid={`revoke-share-${recipe.id}`}
                  type="button"
                  className={studio.toolbarGhost}
                  onClick={async () => {
                    const revoked = await revokeShareLinks(recipe.id, user.id);
                    setMessage(
                      revoked === null
                        ? "Revoke failed. Try again."
                        : revoked > 0
                          ? "Share link revoked."
                          : "No active share link to revoke.",
                    );
                  }}
                >
                  Revoke Share
                </button>
                {recipe.isPublic ? (
                  <button
                    data-testid={`unpublish-${recipe.id}`}
                    type="button"
                    className={studio.toolbarGhost}
                    onClick={() => void handleUnpublish(recipe, user.id)}
                  >
                    Unpublish
                  </button>
                ) : null}
                <button
                  data-testid={`delete-${recipe.id}`}
                  type="button"
                  className={studio.toolbarGhost}
                  onClick={() => void handleDelete(recipe, user.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
        {!recipes.length ? (
          <article className={studio.dashCard}>
            <h3>No custom cards yet</h3>
            <p>Create your first custom trading card in the studio.</p>
          </article>
        ) : null}
      </div>
    </section>
  );
}
