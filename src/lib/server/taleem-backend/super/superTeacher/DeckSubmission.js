import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });
const EventName = Object.freeze({
  DECK_RETURNED: "DeckReturned",
  DECK_ACCEPTED: "DeckAccepted"
});

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function submittedWhere(deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    status: LibraryStatus.DRAFT,
    deckAssignedToId: { not: null },
    submittedAt: { not: null },
    frozenAt: null
  };
}

async function decide(deckId, accept) {
  validateDeckId(deckId);

  return db.$transaction(async tx => {
    const deck = await tx.library.findFirst({
      where: submittedWhere(deckId)
    });

    if (!deck) throw new Error("Deck is not awaiting review");

    const data = accept
      ? { frozenAt: new Date(), deckAssignedToId: null, submittedAt: null }
      : { submittedAt: null };

    const result = await tx.library.updateMany({
      where: {
        ...submittedWhere(deckId),
        deckAssignedToId: deck.deckAssignedToId,
        submittedAt: deck.submittedAt
      },
      data
    });

    if (result.count !== 1)
      throw new Error("Deck review decision failed");

    await tx.events.create({
      data: {
        type: EventType.PRODUCTION,
        name: accept ? EventName.DECK_ACCEPTED : EventName.DECK_RETURNED,
        metadata: JSON.stringify({
          teacherId: deck.deckAssignedToId,
          deckSlug: deckId
        })
      }
    });

    return tx.library.findUnique({ where: { slug: deckId } });
  });
}

export const DeckSubmission = {

  async reviewDeck(deckId) {
    validateDeckId(deckId);

    return db.library.findFirst({
      where: submittedWhere(deckId)
    });
  },

  async acceptDeck(deckId) {
    return decide(deckId, true);
  },

  async sendBackDeck(deckId) {
    return decide(deckId, false);
  }

};