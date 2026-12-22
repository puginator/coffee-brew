"use client";

export function buildRecipeShareUrl(
  origin: string,
  options: { slug: string; token?: string | null; isSeed?: boolean },
): string {
  if (options.token) {
    return `${origin}/share/${options.token}`;
  }
  if (options.isSeed) {
    return `${origin}/share/seed-${options.slug}`;
  }
  return `${origin}/recipes/${options.slug}`;
}

export function buildCollectibleShareUrl(
  origin: string,
  cardId: string,
  variant?: string | null,
): string {
  const base = `${origin}/share/card/${cardId}`;
  if (!variant || variant === "uncharted") return base;
  return `${base}?v=${encodeURIComponent(variant)}`;
}

export async function shareOrCopy(
  url: string,
  title: string,
  text?: string,
): Promise<"shared" | "copied" | "shown"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text: text ?? title, url });
      return "shared";
    } catch (error) {
      // User cancel should not fall through as failure.
      if (error instanceof DOMException && error.name === "AbortError") {
        return "shown";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return "copied";
    } catch {
      // fall through
    }
  }

  return "shown";
}
