import db from "../../../db.js";
import { ContentType } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  AUDIO_ASSIGNED: "AudioAssigned",
  AUDIO_UNASSIGNED: "AudioUnassigned"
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

async function recordEvents(tx, name, deckSlugs, metadata) {
  await tx.events.createMany({
    data: deckSlugs.map(deckSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ ...metadata, deckSlug })
    }))
  });
}

export const AudioAssignment = {

  async getAssignedAudios(teacherId) {
    validateTeacherId(teacherId);

    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        audioAssignedToId: teacherId,
        frozenAt: { not: null }
      }
    });
  },

  async assignAudio(teacherId, deckId, showExistingVersions = false) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    if (typeof showExistingVersions !== "boolean")
      throw new Error("Invalid Version visibility");

    return db.$transaction(async tx => {
      const teacher = await tx.admin.findUnique({ where: { id: teacherId } });

      if (!teacher || !teacher.isActive)
        throw new Error("Teacher unavailable");

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          frozenAt: { not: null },
          audioAssignedToId: null
        },
        data: {
          audioAssignedToId: teacherId,
          showExistingVersions
        }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be assigned for Audio");

      await recordEvents(tx, EventName.AUDIO_ASSIGNED, deckSlugs, {
        teacherId, showExistingVersions
      });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  async unassignAudio(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          audioAssignedToId: teacherId
        },
        data: {
          audioAssignedToId: null,
          showExistingVersions: false
        }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Audio assignments cannot be removed");

      await recordEvents(tx, EventName.AUDIO_UNASSIGNED, deckSlugs, { teacherId });

      return { teacherId, deckSlugs, count: result.count };
    });
  }

};