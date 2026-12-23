"use client";

import { nanoid } from "nanoid";
import { isConvexConfigured } from "@/lib/config";
import { convexMutationOrThrow, convexQuery } from "@/lib/convex/client";

export interface BrewLogEntry {
  id: string;
  recipeId: string;
  recipeSlug: string;
  recipeTitle: string;
  brewer: string;
  coverImageUrl: string;
  waterGrams: number;
  doseGrams: number;
  /** 1–5 stars. */
  rating: number;
  /** -1 sour … 0 balanced … 1 bitter. */
  taste: number;
  notes: string[];
  comment: string;
  /** Optional coffee-growing country card id (e.g. "ethiopia"). */
  originId?: string;
  /** Optional processing method card id (e.g. "washed"). */
  processId?: string;
  /** Optional cultivar / varietal card id (e.g. "gesha"). */
  varietalId?: string;
  brewedAt: string;
}

/** Brewer name on quick-logged cups that weren't made with a brewer in the deck. */
export const OTHER_BREWER = "Café / other";

export type NewBrewLogEntry = Omit<BrewLogEntry, "id">;

const LOCAL_KEY = "coffee-brew-log";
export const BREW_LOG_UPDATED_EVENT = "coffee-brew-log-updated";

function notifyBrewLogUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BREW_LOG_UPDATED_EVENT));
  }
}

// Signed-out brewers (and local mode) keep their log in this browser only.
function loadLocal(): BrewLogEntry[] {
  try {
    return JSON.parse(
      window.localStorage.getItem(LOCAL_KEY) ?? "[]",
    ) as BrewLogEntry[];
  } catch {
    return [];
  }
}

function saveLocal(entries: BrewLogEntry[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(entries));
}

function onServer(signedIn: boolean) {
  return isConvexConfigured && signedIn;
}

// Uploads brews logged on this device before signing in. Each one leaves local storage only
// once the server has it; the local id lets the server ignore repeats from retries or other tabs.
async function uploadLocalLogs(): Promise<void> {
  for (const { id, ...entry } of loadLocal()) {
    try {
      await convexMutationOrThrow("brewLogs:addBrewLog", {
        ...entry,
        clientId: id,
      });
      saveLocal(loadLocal().filter((item) => item.id !== id));
    } catch {
      // Stays on this device; the next load tries again.
    }
  }
}

let upload: Promise<void> | null = null;

export async function addBrewLog(
  entry: NewBrewLogEntry,
  signedIn: boolean,
): Promise<BrewLogEntry> {
  if (onServer(signedIn)) {
    const id = await convexMutationOrThrow<string>("brewLogs:addBrewLog", {
      ...entry,
    });
    notifyBrewLogUpdated();
    return { ...entry, id };
  }
  const saved = { ...entry, id: nanoid() };
  saveLocal([saved, ...loadLocal()]);
  notifyBrewLogUpdated();
  return saved;
}

export async function listBrewLogs(signedIn: boolean): Promise<BrewLogEntry[]> {
  if (onServer(signedIn)) {
    upload ??= uploadLocalLogs().finally(() => {
      upload = null;
    });
    await upload;
    const saved =
      (await convexQuery<BrewLogEntry[]>("brewLogs:listMyBrewLogs")) ?? [];
    // Anything that couldn't upload still shows.
    return [...loadLocal(), ...saved].sort((a, b) =>
      b.brewedAt.localeCompare(a.brewedAt),
    );
  }
  return loadLocal();
}

export async function deleteBrewLog(
  id: string,
  signedIn: boolean,
): Promise<void> {
  const local = loadLocal();
  if (onServer(signedIn) && !local.some((entry) => entry.id === id)) {
    await convexMutationOrThrow("brewLogs:deleteBrewLog", { id });
  } else {
    saveLocal(local.filter((entry) => entry.id !== id));
  }
  notifyBrewLogUpdated();
}

/** One suggestion for the next brew, from where the taste slider landed. */
export function nextTimeTip(taste: number): string {
  if (taste <= -0.25)
    return "A bit sour: grind slightly finer or use hotter water next time.";
  if (taste >= 0.25)
    return "A bit bitter: grind slightly coarser or shorten the brew next time.";
  return "Balanced. Keep this recipe exactly as it is.";
}

export function tasteLabel(taste: number): string {
  if (taste <= -0.6) return "Sour";
  if (taste <= -0.25) return "Bright";
  if (taste < 0.25) return "Balanced";
  if (taste < 0.6) return "Rich";
  return "Bitter";
}

export const FLAVOR_FAMILIES: {
  name: string;
  color: string;
  notes: string[];
}[] = [
  {
    name: "Fruity",
    color: "#c8413b",
    notes: ["Blueberry", "Strawberry", "Cherry", "Lemon", "Orange", "Peach"],
  },
  {
    name: "Floral",
    color: "#a35380",
    notes: ["Jasmine", "Rose", "Black tea", "Lavender"],
  },
  {
    name: "Sweet",
    color: "#d99a2b",
    notes: ["Caramel", "Honey", "Brown sugar", "Vanilla", "Maple"],
  },
  { name: "Nutty", color: "#8a5a35", notes: ["Almond", "Hazelnut", "Peanut"] },
  {
    name: "Cocoa",
    color: "#5b3a29",
    notes: ["Milk chocolate", "Dark chocolate", "Cocoa"],
  },
  { name: "Spice", color: "#a8622a", notes: ["Cinnamon", "Clove", "Pepper"] },
  { name: "Roasted", color: "#3e3530", notes: ["Toast", "Smoky", "Cereal"] },
  { name: "Earthy", color: "#5e7a45", notes: ["Herbal", "Earthy", "Tobacco"] },
];

const NOTE_INK_LIGHT = "#ffffff";
const NOTE_INK_DARK = "#231811";
const NOTE_FALLBACK_COLOR = "#5a4638";

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const normalized = hex.replace("#", "");
  const value =
    normalized.length === 3
      ? normalized
          .split("")
          .map((part) => `${part}${part}`)
          .join("")
      : normalized;
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return (
    0.2126 * channelLuminance(red) +
    0.7152 * channelLuminance(green) +
    0.0722 * channelLuminance(blue)
  );
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  const darker = Math.min(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  return (lighter + 0.05) / (darker + 0.05);
}

export function noteColor(note: string): string {
  return (
    FLAVOR_FAMILIES.find((family) => family.notes.includes(note))?.color ??
    NOTE_FALLBACK_COLOR
  );
}

export function contrastInk(
  background: string,
  light = "#fff8eb",
  dark = NOTE_INK_DARK,
): string {
  return contrastRatio(dark, background) >= contrastRatio(light, background)
    ? dark
    : light;
}

export function noteInk(background: string): string {
  return contrastInk(background, NOTE_INK_LIGHT, NOTE_INK_DARK);
}

export function noteChipStyle(note: string): {
  backgroundColor: string;
  background: string;
  borderColor: string;
  color: string;
} {
  const backgroundColor = noteColor(note);
  return {
    backgroundColor,
    background: backgroundColor,
    borderColor: backgroundColor,
    color: noteInk(backgroundColor),
  };
}

function mixHex(from: string, toward: string, amount: number): string {
  const parse = (hex: string) => {
    const value = hex.replace("#", "");
    return [
      Number.parseInt(value.slice(0, 2), 16),
      Number.parseInt(value.slice(2, 4), 16),
      Number.parseInt(value.slice(4, 6), 16),
    ] as const;
  };
  const [r1, g1, b1] = parse(from);
  const [r2, g2, b2] = parse(toward);
  const mix = (a: number, b: number) =>
    Math.round(a + (b - a) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}

export function noteTextColor(note: string, background = "#fffdf7"): string {
  let color = noteColor(note);
  for (let step = 0; step < 16 && contrastRatio(color, background) < 4.5; step += 1) {
    color = mixHex(color, NOTE_INK_DARK, 0.16);
  }
  return color;
}
