import { describe, expect, it } from "vitest";
import {
  FLAVOR_FAMILIES,
  contrastInk,
  contrastRatio,
  noteChipStyle,
  noteColor,
  noteInk,
  noteTextColor,
} from "@/lib/brewLog";
import { getBrewerArchetype } from "@/lib/cards";
import { ALL_COLLECTIBLE_CARDS } from "@/lib/collectibles";

const CREAM = "#fff8eb";
const DARK = "#231811";
const SERIAL = "#ffe08a";

describe("tasting note chip contrast", () => {
  it("keeps every flavor family chip readable", () => {
    for (const family of FLAVOR_FAMILIES) {
      const ink = noteInk(family.color);
      expect(contrastRatio(ink, family.color)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses dark ink on gold sweet notes", () => {
    const style = noteChipStyle("Honey");
    expect(style.backgroundColor).toBe(noteColor("Honey"));
    expect(style.color).toBe("#231811");
    expect(contrastRatio(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("falls back to a dark chip when a note has no family", () => {
    const style = noteChipStyle("Bergamot");
    expect(style.backgroundColor).toBe("#5a4638");
    expect(style.color).toBe("#ffffff");
  });

  it("darkens gold notes when they are used as text on cream", () => {
    expect(contrastRatio(noteColor("Honey"), "#fffdf7")).toBeLessThan(4.5);
    expect(contrastRatio(noteTextColor("Honey"), "#fffdf7")).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(noteTextColor("Jasmine")).toBe(noteColor("Jasmine"));
  });
});

describe("card chrome contrast", () => {
  it("keeps collectible pennants and serials readable", () => {
    for (const card of ALL_COLLECTIBLE_CARDS) {
      const ink = contrastInk(card.palette.pennantBg);
      expect(contrastRatio(ink, card.palette.pennantBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(CREAM, card.palette.ribbonBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(SERIAL, card.palette.ribbonBg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses dark ink on gold and pink pennants", () => {
    expect(contrastInk("#d4a017")).toBe(DARK);
    expect(contrastInk("#d46a8c")).toBe(DARK);
  });

  it("keeps brewer archetype pennants and ribbons readable", () => {
    for (const brewer of ["Hario V60", "French Press", "AeroPress", "Fellow Aiden"]) {
      const archetype = getBrewerArchetype(brewer);
      const ink = contrastInk(archetype.pennantBg);
      expect(contrastRatio(ink, archetype.pennantBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(SERIAL, archetype.ribbonBg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps rating stars readable on cream surfaces", () => {
    expect(contrastRatio("#7a6554", "#fffdf7")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#b34320", "#fffdf7")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(CREAM, "#94620d")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#ffffff", "#667583")).toBeGreaterThanOrEqual(4.5);
  });
});
