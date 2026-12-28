
import db from "../../../db.js";
import { fail } from "../../../system/fail.js";
import { SuperTeacher } from "./SuperTeacher.js";
import { SuperTeacherManagement } from "./SuperTeacherManagement.js";
import { SuperEvents } from "../superEvents/SuperEvents.js";

const COMPLETION_EVENTS = Object.freeze([
  "DeckAccepted",
  "VersionUploaded",
  "VersionRetimed"
]);

export const SuperTeacherQueries = {

  async getVersions(teacherId, filters = {}) {
    await SuperTeacherManagement.getTeacher(teacherId);

    const where = {
      uploadedById: teacherId,
      librarySlug: { not: null }
    };

    if (filters.unreviewed !== undefined) {
      if (typeof filters.unreviewed !== "boolean")
        fail(400, "Invalid review filter.");

      where.viewedAt = filters.unreviewed ? null : { not: null };
    }

    if (filters.deckId)
      where.librarySlug = filters.deckId;

    return db.audio.findMany({
      where,
      include: {
        library: {
          select: {
            slug: true,
            title: true,
            courseSlug: true,
            groupSlug: true,
            primaryAudioSlug: true
          }
        }
      },
      orderBy: [{ createdAt: "desc" }, { slug: "asc" }]
    });
  },

  async getRecentlyCompleted(teacherId, filters = {}) {
    await SuperTeacherManagement.getTeacher(teacherId);

    return SuperEvents.getTeacherEvents(teacherId, {
      ...filters,
      limit: filters.limit ?? 20,
      name: COMPLETION_EVENTS
    });
  },

  async getDashboard(teacherId) {
    const teacher = await SuperTeacherManagement.getTeacher(teacherId);

    const [
      AssignedDecks,
      AssignedAudios,
      AssignedRetimings,
      Versions,
      RecentlyCompleted
    ] = await Promise.all([
      SuperTeacher.getAssignedDecks(teacherId),
      SuperTeacher.getAssignedAudios(teacherId),
      SuperTeacher.getAssignedRetimings(teacherId),
      SuperTeacherQueries.getVersions(teacherId),
      SuperTeacherQueries.getRecentlyCompleted(teacherId)
    ]);

    return {
      teacher,
      AssignedDecks,
      AssignedAudios,
      AssignedRetimings,
      Versions,
      RecentlyCompleted,

      counts: {
        AssignedDecks: AssignedDecks.length,
        SubmittedDecks: AssignedDecks.filter(d => d.submittedAt !== null).length,
        AssignedAudios: AssignedAudios.length,
        AssignedRetimings: AssignedRetimings.length,
        Versions: Versions.length,
        UnreviewedVersions: Versions.filter(v => v.viewedAt === null).length
      }
    };
  }
};