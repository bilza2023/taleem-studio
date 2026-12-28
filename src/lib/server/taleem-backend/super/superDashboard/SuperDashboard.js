import db from "../../../db.js";
import {
  AdminRole, ContentType, LibraryStatus, InquiryStatus
} from "@prisma/client";
import { SuperEvents } from "../superEvents/SuperEvents.js";

export const SuperDashboard = {

  async getDashboard() {
    const now = new Date();
    const player = { type: ContentType.PLAYER };

    const queries = {
      Courses: db.course.count(),
      Groups: db.group.count(),
      Students: db.user.count(),

      Teachers: db.admin.count({
        where: { role: AdminRole.ADMIN }
      }),

      ActiveTeachers: db.admin.count({
        where: { role: AdminRole.ADMIN, isActive: true }
      }),

      Decks: db.library.count({ where: player }),

      UnassignedDraftDecks: db.library.count({
        where: {
          ...player,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: null,
          frozenAt: null,
          submittedAt: null
        }
      }),

      AssignedDecks: db.library.count({
        where: {
          ...player,
          deckAssignedToId: { not: null },
          frozenAt: null
        }
      }),

      SubmittedDecks: db.library.count({
        where: {
          ...player,
          deckAssignedToId: { not: null },
          submittedAt: { not: null },
          frozenAt: null
        }
      }),

      FrozenDecks: db.library.count({
        where: {
          ...player,
          frozenAt: { not: null }
        }
      }),

      AssignedAudios: db.library.count({
        where: {
          ...player,
          audioAssignedToId: { not: null },
          frozenAt: { not: null }
        }
      }),

      AssignedRetimings: db.audio.count({
        where: {
          retimingAssignedToId: { not: null },
          publishedAt: null,
          primaryFor: { is: null },
          library: {
            is: { ...player, frozenAt: { not: null } }
          }
        }
      }),

      Versions: db.audio.count({
        where: { librarySlug: { not: null } }
      }),

      UnreviewedVersions: db.audio.count({
        where: {
          librarySlug: { not: null },
          viewedAt: null
        }
      }),

      PublishedDecks: db.library.count({
        where: {
          ...player,
          status: LibraryStatus.PUBLISHED
        }
      }),

      ActiveSubscriptions: db.subscription.count({
        where: {
          startsAt: { lte: now },
          cancelledAt: null,
          OR: [{ endsAt: null }, { endsAt: { gte: now } }]
        }
      }),

      OpenInquiries: db.inquiry.count({
        where: { status: InquiryStatus.OPEN }
      }),

      Images: db.image.count(),
      SVGs: db.svg.count()
    };

    const entries = Object.entries(queries);

    const [values, recentEvents] = await Promise.all([
      Promise.all(entries.map(([, query]) => query)),
      SuperEvents.list({ limit: 10 })
    ]);

    return {
      counts: Object.fromEntries(
        entries.map(([name], i) => [name, values[i]])
      ),
      recentEvents
    };
  }
};