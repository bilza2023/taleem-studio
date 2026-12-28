import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

function shape(event) {
  let metadata = null;

  try {
    metadata = JSON.parse(event.metadata);
  } catch {}

  return { ...event, metadata };
}

function date(value) {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) fail(400, "Invalid date.");
  return result;
}

function paginate(items, filters) {
  const limit = Math.min(500, Math.max(1, Math.floor(Number(filters.limit) || 100)));
  const offset = Math.max(0, Math.floor(Number(filters.offset) || 0));

  return items.slice(offset, offset + limit);
}

async function readEvents(filters = {}) {
  const where = {};

  if (filters.type) where.type = filters.type;

  if (filters.name) {
    where.name = Array.isArray(filters.name)
      ? { in: filters.name }
      : filters.name;
  }

  if (filters.from || filters.to) {
    where.createdAt = {};

    if (filters.from) where.createdAt.gte = date(filters.from);
    if (filters.to) where.createdAt.lte = date(filters.to);
  }

  const events = await db.events.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }]
  });

  return events.map(shape);
}

export const SuperEvents = {

  async list(filters = {}) {
    return paginate(await readEvents(filters), filters);
  },

  async getTeacherEvents(teacherId, filters = {}) {
    if (!Number.isInteger(teacherId) || teacherId < 1)
      fail(400, "Invalid Teacher ID.");

    const events = await readEvents(filters);

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.teacherId === teacherId ||
        m.fromTeacherId === teacherId ||
        m.toTeacherId === teacherId
      )
    ), filters);
  },

  async getDeckEvents(deckId, filters = {}) {
    if (typeof deckId !== "string" || !deckId.trim())
      fail(400, "Invalid Deck ID.");

    const [versions, history, events] = await Promise.all([
      db.audio.findMany({
        where: { librarySlug: deckId },
        select: { slug: true }
      }),
      db.events.findMany({
        where: { metadata: { contains: JSON.stringify(deckId) } }
      }),
      readEvents(filters)
    ]);

    const audioSlugs = new Set(versions.map(v => v.slug));

    // Include historical Versions that may have been deleted.
    for (const event of history.map(shape)) {
      const m = event.metadata;

      if (m?.deckSlug === deckId && m.audioSlug)
        audioSlugs.add(m.audioSlug);

      if (m?.sourceDeckSlug === deckId && m.sourceAudioSlug)
        audioSlugs.add(m.sourceAudioSlug);
    }

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.deckSlug === deckId ||
        m.sourceDeckSlug === deckId ||
        audioSlugs.has(m.audioSlug) ||
        audioSlugs.has(m.sourceAudioSlug)
      )
    ), filters);
  },

  async getVersionEvents(audioId, filters = {}) {
    if (typeof audioId !== "string" || !audioId.trim())
      fail(400, "Invalid Version ID.");

    const events = await readEvents(filters);

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.audioSlug === audioId ||
        m.sourceAudioSlug === audioId ||
        m.previousPrimary === audioId
      )
    ), filters);
  }
};