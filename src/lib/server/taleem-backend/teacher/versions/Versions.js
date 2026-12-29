import db from "../../../db.js";
import { config } from "../../../../config.js";
import { ContentType } from "@prisma/client";
import { join, extname } from "node:path";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { injectPresentation } from "../../presentation/index.js";
import { zodPresentation } from "../../presentation/schema.js";
import { prepareForReview as buildReviewDeck } from "../../common/prepareForReview.js";
import {
  createTimingShell,
  applyVersionTimings
} from "../../super/superVersions/SuperVersions.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_UPLOADED: "VersionUploaded"
});

const AudioExtensions = Object.freeze([".mp3", ".wav", ".opus", ".ogg"]);

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId, deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    frozenAt: { not: null },
    audioAssignedToId: teacherId
  };
}

function visibleWhere(teacherId) {
  return {
    OR: [
      { uploadedById: teacherId },
      {
        library: {
          is: {
            audioAssignedToId: teacherId,
            showExistingVersions: true
          }
        }
      }
    ],
    library: {
      is: {
        type: ContentType.PLAYER,
        frozenAt: { not: null }
      }
    }
  };
}

function sameItemStructure(expected, actual) {
  if (!actual || expected.name !== actual.name || expected.type !== actual.type)
    return false;

  const expectedItems = expected.spItems || [];
  const actualItems = actual.spItems || [];

  return Array.isArray(actualItems) &&
    expectedItems.length === actualItems.length &&
    expectedItems.every((item, i) => sameItemStructure(item, actualItems[i]));
}
function normalizeTimings(deck, timings) {
  if (timings == null) return null;

  try {
    const shell = typeof timings === "string"
      ? JSON.parse(timings)
      : structuredClone(timings);

    // New presentation format.
    if (shell?.version === "presentation-v1") {
      const presentation = zodPresentation.parse(shell);
      injectPresentation(JSON.parse(deck.body), presentation);
      return JSON.stringify(presentation);
    }

    // Existing timing shell format — unchanged.
    const expected = createTimingShell(deck.slug, deck.body);

    if (
      shell.deckSlug !== expected.deckSlug ||
      shell.structureHash !== expected.structureHash ||
      !Array.isArray(shell.deck) ||
      shell.deck.length !== expected.deck.length
    ) return null;

    const matches = expected.deck.every((slide, i) => {
      const actual = shell.deck[i];

      return actual &&
        slide.name === actual.name &&
        slide.type === actual.type &&
        Array.isArray(actual.data) &&
        slide.data.length === actual.data.length &&
        slide.data.every((item, j) => sameItemStructure(item, actual.data[j]));
    });

    return matches ? JSON.stringify(shell) : null;

  } catch {
    return null;
  }
}

async function requireAssignment(client, teacherId, deckId) {
  const deck = await client.library.findFirst({
    where: assignedWhere(teacherId, deckId)
  });

  if (!deck) throw new Error("Audio assignment unavailable");

  return deck;
}

async function requireVisibleVersion(teacherId, audioId) {
  const version = await db.audio.findFirst({
    where: {
      ...visibleWhere(teacherId),
      slug: audioId
    },
    include: { library: true }
  });

  if (!version) throw new Error("Version unavailable");

  return version;
}

export const Versions = {

  async list(teacherId, deckId) {
    validateTeacherId(teacherId);

    return db.audio.findMany({
      where: {
        ...visibleWhere(teacherId),
        ...(deckId !== undefined ? { librarySlug: deckId } : {})
      },
      orderBy: { createdAt: "desc" }
    });
  },

  async get(teacherId, audioId) {
    validateTeacherId(teacherId);

    return db.audio.findFirst({
      where: {
        ...visibleWhere(teacherId),
        slug: audioId
      }
    });
  },

  async getTimingShell(teacherId, deckId) {
    validateTeacherId(teacherId);

    const deck = await requireAssignment(db, teacherId, deckId);

    return createTimingShell(deck.slug, deck.body);
  },
async prepareForReview(teacherId, deckId, audioId) {
  validateTeacherId(teacherId);
  const version = await requireVisibleVersion(teacherId, audioId);
  return buildReviewDeck(deckId, version);
},
  async previewVersion(teacherId, audioId) {
    validateTeacherId(teacherId);

    const version = await requireVisibleVersion(teacherId, audioId);

    if (!version.fileName || !version.timings)
      throw new Error("Incomplete Version");

    const deck = applyVersionTimings(
      version.librarySlug,
      version.library.body,
      version.timings
    );

    deck.audio = version.fileName;

    return deck;
  },

  async uploadVersion(teacherId, deckId, { title, file, timings }) {
    validateTeacherId(teacherId);

    if (typeof deckId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(deckId))
      throw new Error("Invalid Deck ID");

    if (typeof title !== "string" || !title.trim())
      throw new Error("Version title required");

    if (!file || typeof file.name !== "string" ||
        typeof file.arrayBuffer !== "function")
      throw new Error("Invalid Audio file");

    const extension = extname(file.name).toLowerCase();

    if (!AudioExtensions.includes(extension))
      throw new Error("Unsupported Audio format");

    const buffer = Buffer.from(await file.arrayBuffer());

    if (!buffer.length) throw new Error("Empty Audio file");

    let createdPath;

    try {
      return await db.$transaction(async tx => {
        const teacher = await tx.admin.findUnique({
          where: { id: teacherId }
        });

        if (!teacher || !teacher.isActive)
          throw new Error("Teacher unavailable");

        const deck = await requireAssignment(tx, teacherId, deckId);
        const savedTimings = normalizeTimings(deck, timings);

        const audioDir = join(config.contentDir, "audio");
        await mkdir(audioDir, { recursive: true });

        const existing = await tx.audio.findMany({
          where: { librarySlug: deckId },
          select: { slug: true }
        });

        let sequence = existing.length + 1;

        for (const version of existing) {
          if (!version.slug.startsWith(`${deckId}-`)) continue;

          const number = Number(version.slug.slice(deckId.length + 1));

          if (Number.isSafeInteger(number) && number >= sequence)
            sequence = number + 1;
        }

        let slug, fileName;

        while (true) {
          slug = `${deckId}-${sequence}`;
          fileName = `${slug}${extension}`;

          const existingVersion = await tx.audio.findUnique({
            where: { slug }
          });

          if (existingVersion) {
            sequence++;
            continue;
          }

          const filePath = join(audioDir, fileName);

          try {
            await writeFile(filePath, buffer, { flag: "wx" });
            createdPath = filePath;
            break;
          } catch (error) {
            if (error.code !== "EEXIST") throw error;
            sequence++;
          }
        }

        const version = await tx.audio.create({
          data: {
            slug,
            title: title.trim(),
            fileName,
            librarySlug: deckId,
            uploadedById: teacherId,
            timings: savedTimings
          }
        });

        await tx.events.create({
          data: {
            type: EventType.PRODUCTION,
            name: EventName.VERSION_UPLOADED,
            metadata: JSON.stringify({
              teacherId,
              deckSlug: deckId,
              audioSlug: slug,
              fileName,
              timingsAccepted: savedTimings !== null
            })
          }
        });

        return {
          ...version,
          timingsAccepted: savedTimings !== null
        };
      }, { timeout: 30000 });

    } catch (error) {
      if (createdPath) await rm(createdPath, { force: true });
      throw error;
    }
  }

};