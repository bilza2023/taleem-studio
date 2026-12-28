
import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { trackEvent } from "../../../modules/analytics.js";

const TYPES = Object.values(ContentType);
const STATUSES = Object.values(LibraryStatus);
const PLACEHOLDER_AUDIO = ["music.mp3", "music.opus"];
const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];
const str = value => typeof value === "string" ? value.trim() : "";

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function shape(item) {
  return { ...item, tags: parseList(item.tags) };
}

function withFlags(item) {
  const { body, narration, ...rest } = item;
  let hasDeck = false;
  let hasAudio = !!item.primaryAudioSlug;

  try {
    const deck = JSON.parse(body);
    hasDeck = Array.isArray(deck?.deck) && deck.deck.length > 0;
    hasAudio ||= !!deck?.audio && !PLACEHOLDER_AUDIO.includes(deck.audio);
  } catch {}

  return { ...shape(rest), hasDeck, hasAudio, hasNarration: !!narration?.trim() };
}

function jsonText(value) {
  if (value === null || typeof value === "string") return value;
  if (typeof value === "object") return JSON.stringify(value);
  fail(400, "Invalid content.");
}

function fields(input) {
  const data = {};

  if (input.title !== undefined) {
    if (!str(input.title)) fail(400, "Title cannot be empty.");
    data.title = str(input.title);
  }

  for (const key of ["description", "thumbnail", "narration"]) {
    if (input[key] !== undefined) data[key] = input[key];
  }

  if (input.body !== undefined) data.body = jsonText(input.body);
  if (input.meta !== undefined) data.meta = jsonText(input.meta);

  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) ||
        !input.tags.every(tag => typeof tag === "string" && tag.trim()))
      fail(400, "Invalid tags.");

    data.tags = JSON.stringify([...new Set(input.tags.map(str))]);
  }

  if (input.sortOrder !== undefined) {
    const sortOrder = Number(input.sortOrder);
    if (!Number.isInteger(sortOrder)) fail(400, "Invalid sort order.");
    data.sortOrder = sortOrder;
  }

  if (input.allowCommunication !== undefined) {
    if (typeof input.allowCommunication !== "boolean")
      fail(400, "Invalid communication setting.");

    data.allowCommunication = input.allowCommunication;
  }

  return data;
}

async function mustExist(client, deckId) {
  const item = await client.library.findUnique({
    where: { slug: str(deckId) }
  });

  if (!item) fail(404, "Library item not found.");
  return item;
}

async function requireGroup(client, courseSlug, groupSlug) {
  const group = await client.group.findUnique({
    where: { courseSlug_slug: { courseSlug, slug: groupSlug } }
  });

  if (!group) fail(404, "Group not found in Course.");
}

function hasAssignment(item) {
  return item.deckAssignedToId !== null ||
    item.audioAssignedToId !== null ||
    item.submittedAt !== null;
}

async function requireNoAssignments(client, item) {
  const retimings = await client.audio.count({
    where: {
      librarySlug: item.slug,
      retimingAssignedToId: { not: null }
    }
  });

  if (hasAssignment(item) || retimings)
    fail(409, "Library item has outstanding assignments.");
}

function recordPublish(item) {
  trackEvent("lesson.publish", {
    slug: item.slug,
    courseSlug: item.courseSlug,
    role: "admin"
  });
}

export const SuperSyllabus = {

  async getDecks(filters = {}) {
    const where = {};

    if (filters.courseSlug) where.courseSlug = str(filters.courseSlug);
    if (filters.groupSlug) where.groupSlug = str(filters.groupSlug);
    if (filters.tag) where.tags = { contains: JSON.stringify(filters.tag) };

    if (filters.type) {
      if (!TYPES.includes(filters.type)) fail(400, "Invalid content type.");
      where.type = filters.type;
    }

    if (filters.status) {
      const statuses = Array.isArray(filters.status)
        ? filters.status : [filters.status];

      if (!statuses.every(s => STATUSES.includes(s)))
        fail(400, "Invalid Library status.");

      where.status = { in: statuses };
    }

    const items = await db.library.findMany({ where, orderBy: ORDER });
    return items.map(withFlags);
  },

  async getDeck(deckId) {
    return shape(await mustExist(db, deckId));
  },

  async createDeck(input) {
    const slug = str(input.slug);
    const courseSlug = str(input.courseSlug);
    const groupSlug = str(input.groupSlug);
    const type = input.type ?? ContentType.PLAYER;
    const status = input.status ?? LibraryStatus.DRAFT;

    if (!slug || !courseSlug || !groupSlug)
      fail(400, "Slug, Course and Group are required.");

    if (!TYPES.includes(type)) fail(400, "Invalid content type.");

    if (![LibraryStatus.DRAFT, LibraryStatus.PUBLISHED].includes(status))
      fail(400, "Invalid initial status.");

    if (type === ContentType.PLAYER && status !== LibraryStatus.DRAFT)
      fail(400, "A new Deck must begin as a Draft.");

    try {
      const item = await db.$transaction(async tx => {
        await requireGroup(tx, courseSlug, groupSlug);

        return tx.library.create({
          data: {
            ...fields(input),
            slug,
            courseSlug,
            groupSlug,
            type,
            status,
            title: str(input.title) || slug
          }
        });
      });

      if (item.status === LibraryStatus.PUBLISHED) recordPublish(item);
      return shape(item);
    } catch (err) {
      if (err.code === "P2002") fail(409, "Library slug already exists.");
      throw err;
    }
  },

  async updateDeck(deckId, changes = {}) {
    const result = await db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      const data = fields(changes);

      const editingContent =
        changes.body !== undefined || changes.narration !== undefined;

      if (item.type === ContentType.PLAYER && editingContent &&
          (item.status !== LibraryStatus.DRAFT || item.frozenAt || hasAssignment(item)))
        fail(409, "Deck content is locked.");

      if (changes.status !== undefined && changes.status !== item.status) {
        if (item.type === ContentType.PLAYER)
          fail(409, "Use the Deck production workflow to change publication status.");

        if (![LibraryStatus.DRAFT, LibraryStatus.PUBLISHED].includes(changes.status))
          fail(400, "Invalid status.");

        data.status = changes.status;
      }

      if (changes.courseSlug !== undefined || changes.groupSlug !== undefined) {
        data.courseSlug = str(changes.courseSlug ?? item.courseSlug);
        data.groupSlug = str(changes.groupSlug ?? item.groupSlug);
        await requireGroup(tx, data.courseSlug, data.groupSlug);
      }

      if (!Object.keys(data).length) fail(400, "Nothing to update.");

      const updated = await tx.library.update({
        where: { slug: item.slug },
        data
      });

      return {
        item: updated,
        published: item.status !== LibraryStatus.PUBLISHED &&
          updated.status === LibraryStatus.PUBLISHED
      };
    });

    if (result.published) recordPublish(result.item);
    return shape(result.item);
  },

  async archiveDeck(deckId) {
    return db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      await requireNoAssignments(tx, item);

      return shape(await tx.library.update({
        where: { slug: item.slug },
        data: { status: LibraryStatus.ARCHIVED }
      }));
    });
  },

  // Only unused Drafts can be permanently deleted.
  async deleteDeck(deckId) {
    return db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      await requireNoAssignments(tx, item);

      if (item.status !== LibraryStatus.DRAFT || item.frozenAt)
        fail(409, "Only unfrozen Drafts can be deleted.");

      const [versions, feedback] = await Promise.all([
        tx.audio.count({ where: { librarySlug: item.slug } }),
        tx.feedback.count({ where: { librarySlug: item.slug } })
      ]);

      if (versions || feedback || withFlags(item).hasAudio)
        fail(409, "Library item has dependent content or history.");

      await tx.library.delete({ where: { slug: item.slug } });
      return { ok: true };
    });
  }
};