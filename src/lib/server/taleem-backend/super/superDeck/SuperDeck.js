import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  DECK_FROZEN: "DeckFrozen",
  DECK_UNFROZEN: "DeckUnfrozen"
});

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function parseDeckBody(body) {
  const deck = JSON.parse(body);

  if (!deck || !Array.isArray(deck.deck) || !deck.deck.length)
    throw new Error("Invalid or empty Deck");

  return deck;
}

async function recordEvent(tx, name, deckSlug) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ deckSlug })
    }
  });
}

export const SuperDeck = {

  async freeze(deckId) {
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: {
          slug: deckId,
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          frozenAt: null,
          deckAssignedToId: null,
          submittedAt: null
        }
      });

      if (!deck) throw new Error("Deck cannot be frozen directly");

      parseDeckBody(deck.body);

      const frozenDeck = await tx.library.update({
        where: { slug: deckId },
        data: { frozenAt: new Date() }
      });

      await recordEvent(tx, EventName.DECK_FROZEN, deckId);

      return frozenDeck;
    });
  },

  async unfreeze(deckId) {
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: {
          slug: deckId,
          type: ContentType.PLAYER,
          frozenAt: { not: null }
        },
        include: { Versions: true }
      });

      if (!deck) throw new Error("Frozen Deck not found");

      const body = parseDeckBody(deck.body);

      if (
        deck.Versions.length ||
        deck.primaryAudioSlug ||
        deck.audioAssignedToId !== null ||
        body.audio ||
        deck.status !== LibraryStatus.DRAFT
      ) {
        return {
          unfrozen: false,
          deckSlug: deckId,
          Versions: deck.Versions,
          primaryAudioSlug: deck.primaryAudioSlug,
          audioAssignedToId: deck.audioAssignedToId,
          bodyAudio: body.audio ?? null,
          status: deck.status
        };
      }

      const unfrozenDeck = await tx.library.update({
        where: { slug: deckId },
        data: { frozenAt: null }
      });

      await recordEvent(tx, EventName.DECK_UNFROZEN, deckId);

      return { unfrozen: true, deck: unfrozenDeck };
    });
  }

};