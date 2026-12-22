import { describe, expect, it } from "vitest";
import {
  buildCollectibleShareUrl,
  buildRecipeShareUrl,
} from "@/lib/share";

describe("share url helpers", () => {
  it("builds seed and token recipe share urls", () => {
    expect(
      buildRecipeShareUrl("https://example.com", {
        slug: "hario-v60",
        isSeed: true,
      }),
    ).toBe("https://example.com/share/seed-hario-v60");

    expect(
      buildRecipeShareUrl("https://example.com", {
        slug: "custom-brew",
        token: "abc123",
      }),
    ).toBe("https://example.com/share/abc123");
  });

  it("builds collectible share urls with optional variant", () => {
    expect(buildCollectibleShareUrl("https://example.com", "ethiopia")).toBe(
      "https://example.com/share/card/ethiopia",
    );
    expect(
      buildCollectibleShareUrl("https://example.com", "gesha", "holo"),
    ).toBe("https://example.com/share/card/gesha?v=holo");
    expect(
      buildCollectibleShareUrl("https://example.com", "gesha", "uncharted"),
    ).toBe("https://example.com/share/card/gesha");
  });
});
