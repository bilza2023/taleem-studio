import db from "../../../db.js";
import { ContentType } from "@prisma/client";

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId) {
  return {
    type: ContentType.PLAYER,
    audioAssignedToId: teacherId,
    frozenAt: { not: null }
  };
}

function includeVersions(teacherId) {
  return {
    Versions: {
      where: {
        OR: [
          { uploadedById: teacherId },
          { library: { is: { showExistingVersions: true } } }
        ]
      },
      orderBy: { createdAt: "desc" }
    }
  };
}

function prepareAssignment(deck) {
  if (!deck) return null;

  const primaryVisible = deck.Versions.some(
    version => version.slug === deck.primaryAudioSlug
  );

  if (!deck.showExistingVersions && !primaryVisible) {
    const body = JSON.parse(deck.body);
    delete body.audio;

    return {
      ...deck,
      primaryAudioSlug: null,
      body: JSON.stringify(body)
    };
  }

  return deck;
}

export const AssignedAudios = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    const decks = await db.library.findMany({
      where: assignedWhere(teacherId),
      include: includeVersions(teacherId)
    });

    return decks.map(prepareAssignment);
  },

  async get(teacherId, deckId) {
    validateTeacherId(teacherId);

    const deck = await db.library.findFirst({
      where: {
        ...assignedWhere(teacherId),
        slug: deckId
      },
      include: includeVersions(teacherId)
    });

    return prepareAssignment(deck);
  }

};