import db from "../../../db.js";
import { ContentType } from "@prisma/client";
import { applyVersionTimings } from "../../super/superVersions/SuperVersions.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_RETIMED: "VersionRetimed"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId) {
  return {
    retimingAssignedToId: teacherId,
    publishedAt: null,
    primaryFor: { is: null },
    library: {
      is: {
        type: ContentType.PLAYER,
        frozenAt: { not: null }
      }
    }
  };
}

function prepareAssignment(version) {
  if (!version) return null;

  const body = JSON.parse(version.library.body);
  delete body.audio;

  return {
    ...version,
    library: {
      ...version.library,
      body: JSON.stringify(body),
      primaryAudioSlug: null
    }
  };
}

export const AssignedRetimings = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    const versions = await db.audio.findMany({
      where: assignedWhere(teacherId),
      include: { library: true }
    });

    return versions.map(prepareAssignment);
  },

  async get(teacherId, audioId) {
    validateTeacherId(teacherId);

    const version = await db.audio.findFirst({
      where: {
        ...assignedWhere(teacherId),
        slug: audioId
      },
      include: { library: true }
    });

    return prepareAssignment(version);
  },

  async saveTimings(teacherId, audioId, timings) {
    validateTeacherId(teacherId);

    const shell = typeof timings === "string"
      ? JSON.parse(timings)
      : structuredClone(timings);

    return db.$transaction(async tx => {
      const version = await tx.audio.findFirst({
        where: {
          ...assignedWhere(teacherId),
          slug: audioId
        },
        include: { library: true }
      });

      if (!version) throw new Error("Retiming assignment unavailable");

      applyVersionTimings(
        version.librarySlug,
        version.library.body,
        shell
      );

      const retimedVersion = await tx.audio.update({
        where: { slug: audioId },
        data: {
          timings: JSON.stringify(shell),
          retimedById: teacherId,
          retimedAt: new Date(),
          retimingAssignedToId: null,
          viewedAt: null
        }
      });

      await tx.events.create({
        data: {
          type: EventType.PRODUCTION,
          name: EventName.VERSION_RETIMED,
          metadata: JSON.stringify({
            teacherId,
            audioSlug: audioId,
            deckSlug: version.librarySlug
          })
        }
      });

      return retimedVersion;
    });
  }

};