import db from "../../../db.js";
import { ContentType } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  RETIMING_ASSIGNED: "RetimingAssigned",
  RETIMING_UNASSIGNED: "RetimingUnassigned"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function normalizeAudioSlugs(audioId) {
  const slugs = [...new Set(Array.isArray(audioId) ? audioId : [audioId])];
  if (!slugs.length || slugs.some(s => typeof s !== "string" || !s.trim()))
    throw new Error("Invalid Version selection");
  return slugs;
}

function retimableWhere() {
  return {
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

async function recordEvents(tx, name, audioSlugs, teacherId) {
  await tx.events.createMany({
    data: audioSlugs.map(audioSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ teacherId, audioSlug })
    }))
  });
}

export const RetimingAssignment = {

  async getAssignedRetimings(teacherId) {
    validateTeacherId(teacherId);

    return db.audio.findMany({
      where: {
        ...retimableWhere(),
        retimingAssignedToId: teacherId
      },
      include: { library: true }
    });
  },

  async assignRetiming(teacherId, audioId) {
    validateTeacherId(teacherId);
    const audioSlugs = normalizeAudioSlugs(audioId);

    return db.$transaction(async tx => {
      const teacher = await tx.admin.findUnique({ where: { id: teacherId } });

      if (!teacher || !teacher.isActive)
        throw new Error("Teacher unavailable");

      const result = await tx.audio.updateMany({
        where: {
          ...retimableWhere(),
          slug: { in: audioSlugs },
          retimingAssignedToId: null
        },
        data: {
          retimingAssignedToId: teacherId
        }
      });

      if (result.count !== audioSlugs.length)
        throw new Error("One or more Versions cannot be assigned for Retiming");

      await recordEvents(tx, EventName.RETIMING_ASSIGNED, audioSlugs, teacherId);

      return { teacherId, audioSlugs, count: result.count };
    });
  },

  async unassignRetiming(teacherId, audioId) {
    validateTeacherId(teacherId);
    const audioSlugs = normalizeAudioSlugs(audioId);

    return db.$transaction(async tx => {
      const result = await tx.audio.updateMany({
        where: {
          slug: { in: audioSlugs },
          retimingAssignedToId: teacherId
        },
        data: {
          retimingAssignedToId: null
        }
      });

      if (result.count !== audioSlugs.length)
        throw new Error("One or more Retiming assignments cannot be removed");

      await recordEvents(tx, EventName.RETIMING_UNASSIGNED, audioSlugs, teacherId);

      return { teacherId, audioSlugs, count: result.count };
    });
  }

};