import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import { mkdtempSync, rmSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { File } from "node:buffer";
import { execFileSync } from "node:child_process";

const testConfig = vi.hoisted(() => ({ contentDir: null }));

vi.mock("../../../src/lib/config.js", () => ({
  config: testConfig
}));

let db, Super, Teacher, teacher, tempDir, audioDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [
    {
      type: "titleAndText",
      start: 0,
      end: 10,
      data: [{ name: "title", content: "Mathematics", showAt: 0 }]
    }
  ]
};

async function getDeck(slug = "deck-001") {
  return db.library.findUnique({ where: { slug } });
}

async function getVersion(slug) {
  return db.audio.findUnique({ where: { slug } });
}

async function createDeck(slug) {
  return db.library.create({
    data: {
      slug,
      title: "Test Deck",
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1",
      body: JSON.stringify(body),
      frozenAt: new Date()
    }
  });
}

async function upload(duration = 20) {
  const timings = await Teacher.Versions.getTimingShell(teacher.id, "deck-001");
  timings.deck[0].end = duration;

  return Teacher.Versions.uploadVersion(teacher.id, "deck-001", {
    title: "Test Version",
    file: new File(["audio-content"], "recording.opus", { type: "audio/ogg" }),
    timings
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-version-management-"));
  const databasePath = join(tempDir, "test.db");
  process.env.DATABASE_URL = `file:${databasePath}`;

  testConfig.contentDir = join(tempDir, "content");
  audioDir = join(testConfig.contentDir, "audio");

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ default: db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));
  ({ Teacher } = await import("../../../src/lib/server/taleem-backend/teacher/Teacher.js"));

  const { config } = await import("../../../src/lib/config.js");

  if (config.contentDir !== testConfig.contentDir)
    throw new Error("Unsafe Audio storage directory");

  const databases = await db.$queryRaw`PRAGMA database_list`;

  if (!databases.some(d => d.file === databasePath))
    throw new Error("Unsafe test database");

  teacher = await db.admin.create({
    data: { email: "teacher@test.com", password: "test" }
  });

  await db.course.create({
    data: { slug: "math", title: "Mathematics" }
  });

  await db.group.create({
    data: { courseSlug: "math", slug: "chapter-1", title: "Chapter 1" }
  });
}, 30000);

beforeEach(async () => {
  await db.events.deleteMany();
  await db.library.updateMany({ data: { primaryAudioSlug: null } });
  await db.audio.deleteMany();
  await db.library.deleteMany();

  rmSync(audioDir, { recursive: true, force: true });
  mkdirSync(audioDir, { recursive: true });

  await createDeck("deck-001");
  await Super.Teacher.assignAudio(teacher.id, "deck-001");
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Super.Versions.deleteVersion", () => {

  it("deletes the Version record and physical Audio file", async () => {
    const version = await upload();

    const result = await Super.Versions.deleteVersion(version.slug);

    expect(result.deleted).toBe(true);
    expect(await getVersion(version.slug)).toBeNull();
    expect(existsSync(join(audioDir, version.fileName))).toBe(false);
  });

  it("records Version deletion as an Event", async () => {
    const version = await upload();

    await Super.Versions.deleteVersion(version.slug);

    const event = await db.events.findFirst({
      where: { name: "VersionDeleted" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).audioSlug).toBe(version.slug);
  });

  it("does not affect the Deck or its other Versions", async () => {
    const first = await upload();
    const second = await upload();
    const before = await getDeck();

    await Super.Versions.deleteVersion(first.slug);

    const after = await getDeck();

    expect(after.body).toBe(before.body);
    expect(after.frozenAt).toEqual(before.frozenAt);
    expect(await getVersion(second.slug)).not.toBeNull();
    expect(existsSync(join(audioDir, second.fileName))).toBe(true);
  });

  it("prevents deletion of the primary Version", async () => {
    const version = await upload();
    await Super.Versions.publishVersion(version.slug);

    await expect(
      Super.Versions.deleteVersion(version.slug)
    ).rejects.toThrow();

    expect(await getVersion(version.slug)).not.toBeNull();
    expect(existsSync(join(audioDir, version.fileName))).toBe(true);
  });

  it("allows deletion of a former primary Version", async () => {
    const first = await upload();
    const second = await upload(30);

    await Super.Versions.publishVersion(first.slug);
    await Super.Versions.publishVersion(second.slug);

    await Super.Versions.deleteVersion(first.slug);

    expect(await getVersion(first.slug)).toBeNull();
    expect((await getDeck()).primaryAudioSlug).toBe(second.slug);
    expect(existsSync(join(audioDir, second.fileName))).toBe(true);
  });

  it("prevents deletion while Retiming is assigned", async () => {
    const version = await upload();

    await Super.Teacher.assignRetiming(teacher.id, version.slug);

    await expect(
      Super.Versions.deleteVersion(version.slug)
    ).rejects.toThrow();

    expect(await getVersion(version.slug)).not.toBeNull();
  });

  it("allows cleanup of a Version with a missing Audio file", async () => {
    const version = await upload();

    rmSync(join(audioDir, version.fileName));

    await Super.Versions.deleteVersion(version.slug);

    expect(await getVersion(version.slug)).toBeNull();
  });

  it("rejects deletion of a nonexistent Version", async () => {
    await expect(
      Super.Versions.deleteVersion("missing-version")
    ).rejects.toThrow();
  });

});

describe("Super.Versions.createDeckFromVersion", () => {

  it("creates a new frozen Deck in the same Course and Group", async () => {
    const source = await upload();

    await Super.Versions.createDeckFromVersion(source.slug, "summary-deck");

    const deck = await getDeck("summary-deck");

    expect(deck.courseSlug).toBe("math");
    expect(deck.groupSlug).toBe("chapter-1");
    expect(deck.frozenAt).toBeInstanceOf(Date);
    expect(deck.status).toBe("DRAFT");
    expect(deck.primaryAudioSlug).toBeNull();
    expect(deck.deckAssignedToId).toBeNull();
    expect(deck.audioAssignedToId).toBeNull();
  });

  it("creates the new Deck's first Version", async () => {
    const source = await upload();

    const result = await Super.Versions.createDeckFromVersion(
      source.slug, "summary-deck"
    );

    expect(result.version.slug).toBe("summary-deck-1");
    expect(result.version.librarySlug).toBe("summary-deck");
    expect(result.version.uploadedById).toBe(source.uploadedById);
    expect(result.version.publishedAt).toBeNull();
    expect(await db.audio.count()).toBe(2);
  });

  it("copies the Audio file under a new filename", async () => {
    const source = await upload();

    const { version } = await Super.Versions.createDeckFromVersion(
      source.slug, "summary-deck"
    );

    expect(version.fileName).toBe("summary-deck-1.opus");
    expect(version.fileName).not.toBe(source.fileName);

    expect(readFileSync(join(audioDir, version.fileName)))
      .toEqual(readFileSync(join(audioDir, source.fileName)));
  });

  it("preserves the original Deck and Version", async () => {
    const source = await upload();
    await Super.Versions.publishVersion(source.slug);

    const before = await getDeck();

    await Super.Versions.createDeckFromVersion(source.slug, "summary-deck");

    const after = await getDeck();

    expect(after.body).toBe(before.body);
    expect(after.primaryAudioSlug).toBe(source.slug);
    expect(await getVersion(source.slug)).not.toBeNull();
    expect(existsSync(join(audioDir, source.fileName))).toBe(true);
  });

  it("creates an independent timing shell for the new Deck", async () => {
    const source = await upload(45);

    const { version } = await Super.Versions.createDeckFromVersion(
      source.slug, "summary-deck"
    );

    const timings = JSON.parse(version.timings);

    expect(timings.deckSlug).toBe("summary-deck");
    expect(timings.deck[0].end).toBe(45);

    const preview = await Super.Versions.previewVersion(version.slug);

    expect(preview.deck[0].end).toBe(45);
    expect(preview.audio).toBe(version.fileName);
  });

  it("allows independent publication of the new Deck", async () => {
    const source = await upload();

    const { version } = await Super.Versions.createDeckFromVersion(
      source.slug, "summary-deck"
    );

    await Super.Versions.publishVersion(version.slug);

    const deck = await getDeck("summary-deck");

    expect(deck.primaryAudioSlug).toBe(version.slug);
    expect(deck.status).toBe("PUBLISHED");
    expect((await getDeck()).primaryAudioSlug).toBeNull();
  });

  it("records Deck creation from Version as an Event", async () => {
    const source = await upload();

    await Super.Versions.createDeckFromVersion(source.slug, "summary-deck");

    const event = await db.events.findFirst({
      where: { name: "DeckCreatedFromVersion" }
    });

    expect(event).not.toBeNull();

    const metadata = JSON.parse(event.metadata);

    expect(metadata.sourceAudioSlug).toBe(source.slug);
    expect(metadata.deckSlug).toBe("summary-deck");
  });

  it("rejects a duplicate Deck slug and removes the failed Audio copy", async () => {
    const source = await upload();

    await createDeck("summary-deck");

    await expect(
      Super.Versions.createDeckFromVersion(source.slug, "summary-deck")
    ).rejects.toThrow();

    expect(await db.audio.count()).toBe(1);
    expect(existsSync(join(audioDir, "summary-deck-1.opus"))).toBe(false);
    expect(existsSync(join(audioDir, source.fileName))).toBe(true);
  });

  it("does not overwrite an existing destination Audio file", async () => {
    const source = await upload();

    writeFileSync(join(audioDir, "summary-deck-1.opus"), "existing-file");

    await expect(
      Super.Versions.createDeckFromVersion(source.slug, "summary-deck")
    ).rejects.toThrow();

    expect(readFileSync(join(audioDir, "summary-deck-1.opus"), "utf8"))
      .toBe("existing-file");

    expect(await getDeck("summary-deck")).toBeNull();
  });

  it("rejects creation from an incomplete Version", async () => {
    const source = await upload();

    await db.audio.update({
      where: { slug: source.slug },
      data: { timings: null }
    });

    await expect(
      Super.Versions.createDeckFromVersion(source.slug, "summary-deck")
    ).rejects.toThrow();

    expect(await getDeck("summary-deck")).toBeNull();
  });

  it("rejects an invalid new Deck slug", async () => {
    const source = await upload();

    await expect(
      Super.Versions.createDeckFromVersion(source.slug, "../invalid")
    ).rejects.toThrow();
  });

});