import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { rm, readFile } from "node:fs/promises";
import { join } from "node:path";

vi.mock("../../src/lib/config.js", async importOriginal => {
  const actual = await importOriginal();
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const contentDir = await mkdtemp(join(tmpdir(), "taleem-presentation-"));
  return { ...actual, config: { ...actual.config, contentDir } };
});

import { config } from "../../src/lib/config.js";
import db from "../../src/lib/server/db.js";
import { Versions } from "../../src/lib/server/taleem-backend/teacher/versions/Versions.js";
import { extractPresentation } from "../../src/lib/presentation/index.js";
import { mergeTimings } from "../../src/lib/timings/mergeTimings.js";

const slug = "presentation-test-" + randomUUID();
const email = slug + "@example.test";

const deck = {
  version: "deck-v3", name: "Test", theme: "blue", audio: "old.opus",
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

const upload = timings => Versions.uploadVersion(teacher.id, slug, {
  title: "Test recording",
  file: {
    name: "recording.opus",
    arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer
  },
  timings
});

function makePresentation() {
  const result = mergeTimings(deck, [4, 15], 30);
  expect(result.ok).toBe(true);
  return extractPresentation(result.deck);
}

beforeAll(async () => {
  if (!/^file:(?:.*\/)?test\.db(?:\?.*)?$/.test(process.env.DATABASE_URL ?? ""))
    throw new Error("Run only against the configured test.db");

  cleanup = true;

  teacher = await db.admin.create({ data: {
    email, password: "test", isActive: true
  } });

  await db.course.create({ data: {
    slug, title: "Test course"
  } });

  await db.group.create({ data: {
    courseSlug: slug, slug: "group", title: "Test group"
  } });

  await db.library.create({ data: {
    slug, title: "Test deck", type: "PLAYER",
    courseSlug: slug, groupSlug: "group",
    frozenAt: new Date(), audioAssignedToId: teacher.id,
    body: JSON.stringify(deck)
  } });
});

afterAll(async () => {
  try {
    if (cleanup) {
      await db.events.deleteMany({ where: {
        name: "VersionUploaded", metadata: { contains: slug }
      } });
      await db.audio.deleteMany({ where: { librarySlug: slug } });
      await db.library.deleteMany({ where: { slug } });
      await db.group.deleteMany({ where: { courseSlug: slug } });
      await db.course.deleteMany({ where: { slug } });
      await db.admin.deleteMany({ where: { email } });
    }
  } finally {
    await rm(config.contentDir, { recursive: true, force: true });
  }
});

describe("Presentation API", () => {

  it("saves frontend-generated timings in Audio", async () => {
    const presentation = makePresentation();

    const result = await upload(presentation);
    expect(result.timingsAccepted).toBe(true);

    const row = await db.audio.findUnique({ where: { slug: result.slug } });

    expect(row.timings).not.toBeNull();
    expect(JSON.parse(row.timings)).toEqual(presentation);

    // Confirm the audio file was saved.
    const file = await readFile(join(config.contentDir, "audio", row.fileName));
    expect(file.length).toBe(3);

    // Confirm the original deck was not modified.
    const library = await db.library.findUnique({ where: { slug } });
    expect(JSON.parse(library.body)).toEqual(deck);
  });

  it("accepts presentation supplied as a JSON string", async () => {
    const presentation = makePresentation();
    const result = await upload(JSON.stringify(presentation));

    expect(result.timingsAccepted).toBe(true);

    const row = await db.audio.findUnique({ where: { slug: result.slug } });
    expect(JSON.parse(row.timings)).toEqual(presentation);
  });

  it("rejects structural mismatch but saves audio", async () => {
    const presentation = makePresentation();
    presentation.slides[0].data.reverse();

    const result = await upload(presentation);
    expect(result.timingsAccepted).toBe(false);

    const row = await db.audio.findUnique({ where: { slug: result.slug } });
    expect(row.timings).toBeNull();
  });

  it("allows audio-only recordings", async () => {
    const result = await upload(null);
    expect(result.timingsAccepted).toBe(false);

    const row = await db.audio.findUnique({ where: { slug: result.slug } });
    expect(row.timings).toBeNull();
  });

});