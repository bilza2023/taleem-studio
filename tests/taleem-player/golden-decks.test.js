
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { validateDeck } from "../../src/lib/taleem-player/specs/index.js";

const fixtures = [
  {
    name: "Golden Deck - Full Schema Coverage",
    path: "../../src/lib/taleem-player/samples/golden-deck-5dec26.json"
  },
  {
    name: "Golden Deck - Image Variants",
    path: "../../src/lib/taleem-player/samples/golden-deck-image-slides-6dec26.json"
  }
];

describe("Taleem Player - Golden Decks", () => {
  it.each(fixtures)("validates $name", fixture => {
    const deck = JSON.parse(
      readFileSync(new URL(fixture.path, import.meta.url), "utf8")
    );

    expect(deck.version).toBe("deck-v3");

    const result = validateDeck(deck);

    expect(
      result.success,
      JSON.stringify(result.errors, null, 2)
    ).toBe(true);
  });
});
