import { describe, it, expect } from "vitest";
import { validateDeck } from "../../src/lib/taleem-player/specs/index.js";

const validDeck = {
  version: "deck-v3",
  name: "Test Deck",
  theme: "blue",
  slides: [
    {
      type: "titleAndText",
      start: 0,
      end: 10,
      data: [
        { name: "title", content: "Introduction", showAt: 0 },
        { name: "text", content: "Welcome to the lesson", showAt: 2 }
      ]
    }
  ]
};

describe("Taleem Player - Deck Schema", () => {
  it("accepts a valid deck-v3", () => {
    const result = validateDeck(validDeck);
    expect(result.success).toBe(true);
  });

  it("rejects an unsupported deck version", () => {
    const deck = { ...validDeck, version: "deck-v2" };
    const result = validateDeck(deck);
    expect(result.success).toBe(false);
  });

  it("rejects an unknown slide type", () => {
    const deck = {
      ...validDeck,
      slides: [{ ...validDeck.slides[0], type: "unknownSlide" }]
    };
    const result = validateDeck(deck);
    expect(result.success).toBe(false);
  });

  it("rejects a slide without start time", () => {
    const slide = { ...validDeck.slides[0] };
    delete slide.start;

    const result = validateDeck({
      ...validDeck,
      slides: [slide]
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid content structure", () => {
    const deck = {
      ...validDeck,
      slides: [{
        ...validDeck.slides[0],
        data: [{ name: "title", content: 123 }]
      }]
    };

    const result = validateDeck(deck);
    expect(result.success).toBe(false);
  });

  it("rejects a deck with no slides", () => {
    const result = validateDeck({
      ...validDeck,
      slides: []
    });

    expect(result.success).toBe(false);
  });
});