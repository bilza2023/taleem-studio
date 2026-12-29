import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { join } from "node:path";

vi.mock("../../../src/lib/config.js", async importOriginal => {
  const actual = await importOriginal();
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const contentDir = await mkdtemp(join(tmpdir(), "taleem-publish-"));
  return { ...actual, config: { ...actual.config, contentDir } };
});

import { config } from "../../../src/lib/config.js";
import db from "../../../src/lib/server/db.js";
import { Versions } from "../../../src/lib/server/taleem-backend/teacher/versions/Versions.js";
import { SuperVersions } from "../../../src/lib/server/taleem-backend/super/superVersions/SuperVersions.js";
import { extractPresentation } from "../../../src/lib/presentation/index.js";
import { mergeTimings } from "../../../src/lib/timings/mergeTimings.js";

const prefix = "publish-test-" + randomUUID();
const email = prefix + "@example.test";

const deck = {
  version: "deck-v3", name: "Test", theme: "blue", audio: null,
  slides: [
    { type: "titleAndText", start: 0, end: 10, data: [
      { name: "title", content: "Algebra", showAt: 0 },
      { name: "text", content: "Introduction", showAt: 3 }
    ] },
    { type: "eq", start: 10, end: 20, data: [
      { name: "math", content: "x+2=5", showAt: 10, spItems: [
        { name: "text", content: "Subtract 2" }
      ] }
    ] }
  ]
};

let teacher, cleanup = false;

beforeAll(async () => {
  if (!/^file:(?:.*\/)?test\.db(?:\?.*)?$/.test(process.env.DATABASE_URL ?? ""))
    throw new Error("Run only against the configured test.db");

  cleanup = true;

  teacher = await db.admin.create({
    data: { email, password: "test", isActive: true }
  });

  await db.course.create({
    data: { slug: prefix, title: "Publish test" }
  });

  await db.group.create({
    data: { courseSlug: prefix, slug: "group", title: "Test group" }
  });
});

async function createDeck() {
  const slug = prefix + "-" + randomUUID();

  await db.library.create({ data: {
    slug, title: "Test deck", type: "PLAYER", status: "DRAFT",
    courseSlug: prefix, groupSlug: "group",
    frozenAt: new Date(), audioAssignedToId: teacher.id,
    body: JSON.stringify(deck)
  } });

  return slug;
}

async function upload(deckId, taps = [4, 15], duration = 30) {
  const result = mergeTimings(deck, taps, duration);
  expect(result.ok).toBe(true);

  const presentation = extractPresentation(result.deck);

  const audio = await Versions.uploadVersion(teacher.id, deckId, {
    title: "Test recording",
    file: {
      name: "recording.opus",
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer
    },
    timings: presentation
  });

  expect(audio.timingsAccepted).toBe(true);

  return { deckId, audio, presentation, timedDeck: result.deck };
}

const getDeck = slug => db.library.findUnique({ where: { slug } });
const getAudio = slug => db.audio.findUnique({ where: { slug } });

afterAll(async () => {
  try {
    if (cleanup) {
      await db.events.deleteMany({
        where: { metadata: { contains: prefix } }
      });

      await db.library.updateMany({
        where: { courseSlug: prefix },
        data: { primaryAudioSlug: null }
      });

      await db.audio.deleteMany({
        where: { librarySlug: { startsWith: prefix + "-" } }
      });

      await db.library.deleteMany({ where: { courseSlug: prefix } });
      await db.group.deleteMany({ where: { courseSlug: prefix } });
      await db.course.deleteMany({ where: { slug: prefix } });
      await db.admin.deleteMany({ where: { email } });
    }
  } finally {
    await rm(config.contentDir, { recursive: true, force: true });
  }
});

describe("Publish", () => {

  it("publishes a Version with its timings and filename", async () => {
    const f = await upload(await createDeck());
    const original = await getAudio(f.audio.slug);

    await SuperVersions.publish(f.deckId, f.audio.slug);

    const saved = await getDeck(f.deckId);

    expect(saved.status).toBe("PUBLISHED");
    expect(saved.primaryAudioSlug).toBe(f.audio.slug);

    expect(JSON.parse(saved.body)).toEqual({
      ...f.timedDeck, audio: f.audio.fileName
    });

    const audio = await getAudio(f.audio.slug);

    expect(audio.timings).toBe(original.timings);
    expect(audio.fileName).toBe(original.fileName);
    expect(audio.publishedAt).toBeInstanceOf(Date);

    const event = await db.events.findFirst({
      where: {
        name: "VersionPublished",
        metadata: { contains: f.audio.slug }
      }
    });

    expect(event).not.toBeNull();

    await expect(SuperVersions.deleteVersion(f.audio.slug))
      .rejects.toThrow(/primary Version/);
  });

  it("publishes another Version onto an already timed Deck", async () => {
    const deckId = await createDeck();
    const a = await upload(deckId);
    const b = await upload(deckId, [6, 20], 40);

    await SuperVersions.publish(deckId, a.audio.slug);
    await SuperVersions.publish(deckId, b.audio.slug);

    const saved = await getDeck(deckId);

    expect(saved.primaryAudioSlug).toBe(b.audio.slug);

    expect(JSON.parse(saved.body)).toEqual({
      ...b.timedDeck, audio: b.audio.fileName
    });
  });

  it("rejects a Version belonging to a different Deck", async () => {
    const f = await upload(await createDeck());
    const other = await createDeck();

    await expect(SuperVersions.publish(other, f.audio.slug))
      .rejects.toThrow(/does not belong/);

    expect((await getDeck(other)).status).toBe("DRAFT");
    expect((await getDeck(f.deckId)).status).toBe("DRAFT");
  });

  it.each([
    ["unfrozen Deck", f => db.library.update({
      where: { slug: f.deckId },
      data: { frozenAt: null }
    }), /not frozen/],

    ["assigned Retiming", f => db.audio.update({
      where: { slug: f.audio.slug },
      data: { retimingAssignedToId: teacher.id }
    }), /assigned for Retiming/],

    ["missing timings", f => db.audio.update({
      where: { slug: f.audio.slug },
      data: { timings: null }
    }), /Incomplete Version/],

    ["missing audio file", f => rm(
      join(config.contentDir, "audio", f.audio.fileName)
    ), /ENOENT/],

    ["different structure", f => {
      const p = structuredClone(f.presentation);
      p.slides[0].data.reverse();

      return db.audio.update({
        where: { slug: f.audio.slug },
        data: { timings: JSON.stringify(p) }
      });
    }, /name mismatch/]

  ])("rejects %s without publishing", async (_, change, error) => {
    const f = await upload(await createDeck());
    await change(f);

    await expect(SuperVersions.publish(f.deckId, f.audio.slug))
      .rejects.toThrow(error);

    const saved = await getDeck(f.deckId);

    expect(saved.status).toBe("DRAFT");
    expect(saved.primaryAudioSlug).toBeNull();
    expect(JSON.parse(saved.body)).toEqual(deck);
    expect((await getAudio(f.audio.slug)).publishedAt).toBeNull();
  });

});

it("prepares identical reviews for Super and Teacher without saving", async () => {
  const f = await upload(await createDeck());

  const before = await getDeck(f.deckId);
  const audioBefore = await getAudio(f.audio.slug);

  const superReview = await SuperVersions.prepareForReview(
    f.deckId, f.audio.slug
  );

  const teacherReview = await Versions.prepareForReview(
    teacher.id, f.deckId, f.audio.slug
  );

  expect(superReview).toEqual(teacherReview);
  expect(superReview).toEqual({
    ...f.timedDeck, audio: f.audio.fileName
  });

  expect(await getDeck(f.deckId)).toEqual(before);
  expect(await getAudio(f.audio.slug)).toEqual(audioBefore);
});