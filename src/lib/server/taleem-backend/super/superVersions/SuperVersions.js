import db from "../../../db.js";
import { config } from "../../../../config.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { createHash, randomUUID } from "node:crypto";
import { join, basename, extname } from "node:path";
import { constants } from "node:fs";
import { access, copyFile, rename, rm } from "node:fs/promises";
import { prepareForReview as buildReviewDeck } from "../../common/prepareForReview.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_VIEWED: "VersionViewed",
  VERSION_PUBLISHED: "VersionPublished",
  VERSION_DELETED: "VersionDeleted",
  DECK_CREATED_FROM_VERSION: "DeckCreatedFromVersion"
});

function parseJSON(value) {
  return typeof value === "string" ? JSON.parse(value) : structuredClone(value);
}

function audioPath(fileName) {
  if (!fileName || basename(fileName) !== fileName || /[\\/]/.test(fileName))
    throw new Error("Invalid Audio filename");

  if (![".mp3", ".wav", ".opus", ".ogg"].includes(extname(fileName).toLowerCase()))
    throw new Error("Invalid Audio extension");

  return join(config.contentDir, "audio", fileName);
}

function stableJSON(value) {
  if (Array.isArray(value)) return `[${value.map(stableJSON).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value).sort().map(k =>
      `${JSON.stringify(k)}:${stableJSON(value[k])}`).join(",")}}`;

  return JSON.stringify(value);
}

function stripItemTimings(item) {
  delete item.showAt;
  item.spItems?.forEach(stripItemTimings);
}

function structureHash(body) {
  const deck = parseJSON(body);
  delete deck.audio;

  for (const slide of deck.deck) {
    delete slide.start;
    delete slide.end;
    slide.data.forEach(stripItemTimings);
  }

  return createHash("sha256").update(stableJSON(deck)).digest("hex");
}

function itemShell(item) {
  const shell = {};

  if (item.name !== undefined) shell.name = item.name;
  if (item.type !== undefined) shell.type = item.type;
  if (item.showAt !== undefined) shell.showAt = item.showAt;
  if (item.spItems) shell.spItems = item.spItems.map(itemShell);

  return shell;
}

export function createTimingShell(deckSlug, body) {
  const deck = parseJSON(body);

  if (!Array.isArray(deck.deck) || !deck.deck.length)
    throw new Error("Invalid Deck structure");

  return {
    deckSlug,
    structureHash: structureHash(deck),
    deck: deck.deck.map(slide => ({
      type: slide.type,
      name: slide.name,
      start: slide.start,
      end: slide.end,
      data: slide.data.map(itemShell)
    }))
  };
}

function validTime(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function patchItem(item, shell) {
  if (!shell || item.name !== shell.name || item.type !== shell.type)
    throw new Error("Item structure mismatch");

  if (item.showAt !== undefined || shell.showAt !== undefined) {
    if (!validTime(shell.showAt)) throw new Error("Invalid item timing");
    item.showAt = shell.showAt;
  }

  const items = item.spItems || [];
  const shells = shell.spItems || [];

  if (items.length !== shells.length)
    throw new Error("Side panel structure mismatch");

  items.forEach((child, i) => patchItem(child, shells[i]));
}

export function applyVersionTimings(deckSlug, body, timings) {
  const deck = parseJSON(body);
  const shell = parseJSON(timings);

  if (
    !shell ||
    shell.deckSlug !== deckSlug ||
    shell.structureHash !== structureHash(deck) ||
    !Array.isArray(shell.deck) ||
    shell.deck.length !== deck.deck.length
  ) throw new Error("Timing shell does not match frozen Deck");

  let previousEnd = null;

  deck.deck.forEach((slide, i) => {
    const timing = shell.deck[i];

    if (
      slide.type !== timing.type ||
      slide.name !== timing.name ||
      !Array.isArray(timing.data) ||
      slide.data.length !== timing.data.length
    ) throw new Error("Slide structure mismatch");

    if (
      !validTime(timing.start) ||
      !validTime(timing.end) ||
      timing.end <= timing.start ||
      (previousEnd !== null && timing.start !== previousEnd)
    ) throw new Error("Invalid slide timing sequence");

    slide.start = timing.start;
    slide.end = timing.end;
    previousEnd = timing.end;

    slide.data.forEach((item, j) => patchItem(item, timing.data[j]));
  });

  return deck;
}

async function requireVersion(client, audioId) {
  const version = await client.audio.findUnique({
    where: { slug: audioId },
    include: { library: true, primaryFor: true }
  });

  if (!version || !version.library)
    throw new Error("Version not found");

  return version;
}

function prepareVersionDeck(version) {
  if (!version.library.frozenAt)
    throw new Error("Deck is not frozen");

  if (!version.fileName || !version.timings)
    throw new Error("Incomplete Version");

  const deck = applyVersionTimings(
    version.librarySlug,
    version.library.body,
    version.timings
  );

  deck.audio = version.fileName;

  return deck;
}

async function recordEvent(tx, name, metadata) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify(metadata)
    }
  });
}

export const SuperVersions = {

  async getVersions(deckId) {
    return db.audio.findMany({
      where: { librarySlug: deckId },
      orderBy: { createdAt: "desc" }
    });
  },

  async getVersion(audioId) {
    return requireVersion(db, audioId);
  },

  async prepareForReview(deckId, audioId) {
    const version = await requireVersion(db, audioId);
    return buildReviewDeck(deckId, version);
  },

  async previewVersion(audioId) {
    const version = await requireVersion(db, audioId);
    return prepareVersionDeck(version);
  },

  async markVersionViewed(audioId, remarks) {
    if (remarks !== undefined && remarks !== null && typeof remarks !== "string")
      throw new Error("Invalid remarks");

    return db.$transaction(async tx => {
      await requireVersion(tx, audioId);

      const version = await tx.audio.update({
        where: { slug: audioId },
        data: {
          viewedAt: new Date(),
          ...(remarks !== undefined ? { remarks } : {})
        }
      });

      await recordEvent(tx, EventName.VERSION_VIEWED, {
        audioSlug: audioId,
        deckSlug: version.librarySlug
      });

      return version;
    });
  },

  async publishVersion(audioId) {
    return db.$transaction(async tx => {
      const version = await requireVersion(tx, audioId);

      if (version.retimingAssignedToId !== null)
        throw new Error("Version is assigned for Retiming");

      const deckBody = prepareVersionDeck(version);
      await access(audioPath(version.fileName));

      const deck = await tx.library.update({
        where: { slug: version.librarySlug },
        data: {
          body: JSON.stringify(deckBody),
          primaryAudioSlug: version.slug,
          status: LibraryStatus.PUBLISHED
        }
      });

      await tx.audio.update({
        where: { slug: audioId },
        data: { publishedAt: version.publishedAt || new Date() }
      });

      await recordEvent(tx, EventName.VERSION_PUBLISHED, {
        audioSlug: audioId,
        deckSlug: deck.slug,
        previousPrimary: version.library.primaryAudioSlug
      });

      return deck;
    });
  },

  async deleteVersion(audioId) {
    let originalPath, stagedPath;

    try {
      await db.$transaction(async tx => {
        const version = await requireVersion(tx, audioId);

        if (version.primaryFor)
          throw new Error("Cannot delete the primary Version");

        if (version.retimingAssignedToId !== null)
          throw new Error("Version is assigned for Retiming");

        if (version.fileName) {
          originalPath = audioPath(version.fileName);
          const destination = `${originalPath}.${randomUUID()}.deleting`;

          try {
            await rename(originalPath, destination);
            stagedPath = destination;
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
        }

        await tx.audio.delete({ where: { slug: audioId } });

        await recordEvent(tx, EventName.VERSION_DELETED, {
          audioSlug: audioId,
          deckSlug: version.librarySlug
        });
      });
    } catch (error) {
      if (stagedPath) await rename(stagedPath, originalPath);
      throw error;
    }

    if (stagedPath) {
      try {
        await rm(stagedPath, { force: true });
      } catch {
        return { deleted: true, audioSlug: audioId, cleanupPending: true };
      }
    }

    return { deleted: true, audioSlug: audioId };
  },

  async createDeckFromVersion(audioId, slug) {
    if (typeof slug !== "string" || !/^[a-zA-Z0-9_-]+$/.test(slug))
      throw new Error("Invalid new Deck slug");

    let copiedPath;

    try {
      return await db.$transaction(async tx => {
        const source = await requireVersion(tx, audioId);
        const body = prepareVersionDeck(source);

        const audioSlug = `${slug}-1`;
        const fileName = `${audioSlug}${extname(source.fileName)}`;

        await copyFile(
          audioPath(source.fileName),
          audioPath(fileName),
          constants.COPYFILE_EXCL
        );

        copiedPath = audioPath(fileName);

        delete body.audio;
        const original = source.library;

        const deck = await tx.library.create({
          data: {
            slug,
            title: original.title,
            description: original.description,
            thumbnail: original.thumbnail,
            narration: original.narration,
            type: ContentType.PLAYER,
            courseSlug: original.courseSlug,
            groupSlug: original.groupSlug,
            sortOrder: original.sortOrder,
            allowCommunication: original.allowCommunication,
            meta: original.meta,
            tags: original.tags,
            status: LibraryStatus.DRAFT,
            frozenAt: new Date(),
            body: JSON.stringify(body)
          }
        });

        const version = await tx.audio.create({
          data: {
            slug: audioSlug,
            title: source.title,
            tags: source.tags,
            librarySlug: slug,
            fileName,
            timings: JSON.stringify(createTimingShell(slug, body)),
            uploadedById: source.uploadedById
          }
        });

        await recordEvent(tx, EventName.DECK_CREATED_FROM_VERSION, {
          sourceAudioSlug: audioId,
          sourceDeckSlug: source.librarySlug,
          deckSlug: slug,
          audioSlug
        });

        return { deck, version };
      });
    } catch (error) {
      if (copiedPath) await rm(copiedPath, { force: true });
      throw error;
    }
  },

  async publish(deckId, audioId) {
    return db.$transaction(async tx => {
      const version = await requireVersion(tx, audioId);
      const library = version.library;

      if (library.slug !== deckId || library.type !== ContentType.PLAYER)
        throw new Error("Version does not belong to this Deck");

      if (!library.frozenAt)
        throw new Error("Deck is not frozen");

      if (version.retimingAssignedToId !== null)
        throw new Error("Version is assigned for Retiming");

      if (!version.fileName || !version.timings)
        throw new Error("Incomplete Version");

      await access(audioPath(version.fileName));

      const body = buildReviewDeck(deckId, version);

      const deck = await tx.library.update({
        where: { slug: deckId },
        data: {
          body: JSON.stringify(body),
          primaryAudioSlug: version.slug,
          status: LibraryStatus.PUBLISHED
        }
      });

      await tx.audio.update({
        where: { slug: version.slug },
        data: { publishedAt: version.publishedAt ?? new Date() }
      });

      await recordEvent(tx, EventName.VERSION_PUBLISHED, {
        audioSlug: version.slug,
        deckSlug: deckId,
        previousPrimary: library.primaryAudioSlug
      });

      return deck;
    });
  }

};