import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });
const EventName = Object.freeze({
  DECK_SAVED: "DeckSaved",
  DECK_SUBMITTED: "DeckSubmitted"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function normalizeBody(body) {
  const json = typeof body === "string" ? body : JSON.stringify(body);
  const parsed = JSON.parse(json);

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Invalid Deck body");

  return json;
}

function assignedWhere(teacherId, deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    deckAssignedToId: teacherId,
    frozenAt: null
  };
}

function editableWhere(teacherId, deckId) {
  return {
    ...assignedWhere(teacherId, deckId),
    status: LibraryStatus.DRAFT,
    submittedAt: null
  };
}

async function recordEvent(tx, name, teacherId, deckId) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ teacherId, deckSlug: deckId })
    }
  });
}

export const AssignedDecks = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        deckAssignedToId: teacherId,
        frozenAt: null
      }
    });
  },

  async get(teacherId, deckId) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    return db.library.findFirst({
      where: assignedWhere(teacherId, deckId)
    });
  },

  async saveDeck(teacherId, deckId, body) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    const json = normalizeBody(body);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: editableWhere(teacherId, deckId),
        data: { body: json }
      });

      if (result.count !== 1)
        throw new Error("Deck cannot be edited");

      await recordEvent(tx, EventName.DECK_SAVED, teacherId, deckId);

      return tx.library.findUnique({ where: { slug: deckId } });
    });
  },

  async markDeckReady(teacherId, deckId) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: editableWhere(teacherId, deckId)
      });

      if (!deck || !deck.body)
        throw new Error("Deck cannot be submitted");

      normalizeBody(deck.body);

      const result = await tx.library.updateMany({
        where: { ...editableWhere(teacherId, deckId), body: deck.body },
        data: { submittedAt: new Date() }
      });

      if (result.count !== 1)
        throw new Error("Deck submission failed");

      await recordEvent(tx, EventName.DECK_SUBMITTED, teacherId, deckId);

      return tx.library.findUnique({ where: { slug: deckId } });
    });
  }

};