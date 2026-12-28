import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { DeckSubmission } from "./DeckSubmission.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  DECK_ASSIGNED: "DeckAssigned",
  DECK_UNASSIGNED: "DeckUnassigned",
  DECK_REASSIGNED: "DeckReassigned"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function normalizeDeckSlugs(deckId) {
  const slugs = [...new Set(Array.isArray(deckId) ? deckId : [deckId])];
  if (!slugs.length || slugs.some(s => typeof s !== "string" || !s.trim()))
    throw new Error("Invalid Deck selection");
  return slugs;
}

async function requireActiveTeacher(tx, teacherId) {
  const teacher = await tx.admin.findUnique({ where: { id: teacherId } });
  if (!teacher || !teacher.isActive) throw new Error("Teacher unavailable");
  return teacher;
}

async function recordDeckEvents(tx, name, deckSlugs, metadata) {
  await tx.events.createMany({
    data: deckSlugs.map(deckSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ ...metadata, deckSlug })
    }))
  });
}

export const SuperTeacher = {

  async getDashboard(teacherId) {},

  async getAssignedDecks(teacherId) {
    validateTeacherId(teacherId);
    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        deckAssignedToId: teacherId,
        frozenAt: null
      }
    });
  },

  async getAssignedAudios(teacherId) {},
  async getAssignedRetimings(teacherId) {},
  async getVersions(teacherId) {},
  async getRecentlyCompleted(teacherId) {},

  // Deck assignment
  async assignDeck(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      await requireActiveTeacher(tx, teacherId);

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: null,
          frozenAt: null
        },
        data: { deckAssignedToId: teacherId, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be assigned");

      await recordDeckEvents(tx, EventName.DECK_ASSIGNED, deckSlugs, { teacherId });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  // Deck unassignment
  async unassignDeck(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          deckAssignedToId: teacherId,
          frozenAt: null
        },
        data: { deckAssignedToId: null, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be unassigned");

      await recordDeckEvents(tx, EventName.DECK_UNASSIGNED, deckSlugs, { teacherId });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  // Deck reassignment
  async reassignDeck(fromTeacherId, toTeacherId, deckId) {
    validateTeacherId(fromTeacherId);
    validateTeacherId(toTeacherId);
    if (fromTeacherId === toTeacherId) throw new Error("Same Teacher");

    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      await requireActiveTeacher(tx, toTeacherId);

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: fromTeacherId,
          frozenAt: null
        },
        data: { deckAssignedToId: toTeacherId, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be reassigned");

      await recordDeckEvents(tx, EventName.DECK_REASSIGNED, deckSlugs, {
        fromTeacherId, toTeacherId
      });

      return { fromTeacherId, toTeacherId, deckSlugs, count: result.count };
    });
  },

  // Future production processes
  async assignAudio(teacherId, deckId, showExistingVersions) {},
  async assignRetiming(teacherId, audioId) {},
  async unassignAudio(teacherId, deckId) {},
  async unassignRetiming(teacherId, audioId) {},

  // Deck submission and inspection
  ...DeckSubmission

};