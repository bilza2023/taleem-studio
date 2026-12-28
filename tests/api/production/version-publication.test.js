import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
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
      type: "titleAndText", start: 0, end: 10,
      data: [{ name: "title", content: "Introduction", showAt: 0 }]
    },
    {
      type: "titleAndText", start: 10, end: 20,
      data: [{ name: "title", content: "Explanation", showAt: 10 }]
    }
  ]
};

async function getDeck() {
  return db.library.findUnique({ where: { slug: "deck-001" } });
}

async function getVersion(slug) {
  return db.audio.findUnique({ where: { slug } });
}

async function upload(firstEnd = 8, secondEnd = 15) {
  const timings = await Teacher.Versions.getTimingShell(teacher.id, "deck-001");

  timings.deck[0].end = firstEnd;
  timings.deck[0].data[0].showAt = 1;
  timings.deck[1].start = firstEnd;
  timings.deck[1].end = secondEnd;
  timings.deck[1].data[0].showAt = firstEnd + 1;

  return Teacher.Versions.uploadVersion(teacher.id, "deck-001", {
    title: "Test Version",
    file: new File(["audio-content"], "recording.opus", { type: "audio/ogg" }),
    timings
  });
}

async function changeTimings(version, change) {
  const timings = JSON.parse(version.timings);
  change(timings);

  await db.audio.update({
    where: { slug: version.slug },
    data: { timings: JSON.stringify(timings) }
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-publication-"));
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

  await db.library.create({
    data: {
      slug: "deck-001",
      title: "Test Deck",
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1",
      body: JSON.stringify(body),
      frozenAt: new Date()
    }
  });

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

describe("Super.Versions review and preview", () => {

  it("previews a Version using its own Audio and timings", async () => {
    const version = await upload();
    const preview = await Super.Versions.previewVersion(version.slug);

    expect(preview.audio).toBe(version.fileName);
    expect(preview.deck[0].end).toBe(8);
    expect(preview.deck[1].start).toBe(8);
    expect(preview.deck[1].end).toBe(15);
    expect(preview.deck[1].data[0].showAt).toBe(9);
  });

  it("does not modify the Deck during preview", async () => {
    const version = await upload();
    const before = await getDeck();

    await Super.Versions.previewVersion(version.slug);

    const after = await getDeck();

    expect(after.body).toBe(before.body);
    expect(after.primaryAudioSlug).toBeNull();
    expect(after.status).toBe("DRAFT");
  });

  it("marks a Version as viewed and saves remarks", async () => {
    const version = await upload();

    await Super.Versions.markVersionViewed(version.slug, "Good explanation");

    const updated = await getVersion(version.slug);

    expect(updated.viewedAt).toBeInstanceOf(Date);
    expect(updated.remarks).toBe("Good explanation");
    expect(updated.publishedAt).toBeNull();

    expect(await db.events.count({
      where: { name: "VersionViewed" }
    })).toBe(1);
  });

  it("lists Versions newest first", async () => {
    const first = await upload();
    const second = await upload();

    await db.audio.update({
      where: { slug: first.slug },
      data: { createdAt: new Date("2026-01-01") }
    });

    await db.audio.update({
      where: { slug: second.slug },
      data: { createdAt: new Date("2026-01-02") }
    });

    const versions = await Super.Versions.getVersions("deck-001");

    expect(versions.map(v => v.slug)).toEqual([second.slug, first.slug]);
  });

});

describe("Super.Versions.publishVersion", () => {

  it("publishes a Version as the primary Audio", async () => {
    const version = await upload();

    await Super.Versions.publishVersion(version.slug);

    const deck = await getDeck();
    const published = await getVersion(version.slug);

    expect(deck.primaryAudioSlug).toBe(version.slug);
    expect(deck.status).toBe("PUBLISHED");
    expect(published.publishedAt).toBeInstanceOf(Date);
  });

  it("copies slide and item timings into the original Deck", async () => {
    const version = await upload(12, 25);

    await Super.Versions.publishVersion(version.slug);

    const deck = JSON.parse((await getDeck()).body);

    expect(deck.audio).toBe(version.fileName);
    expect(deck.deck[0].end).toBe(12);
    expect(deck.deck[1].start).toBe(12);
    expect(deck.deck[1].end).toBe(25);
    expect(deck.deck[1].data[0].showAt).toBe(13);
    expect(deck.deck[1].data[0].content).toBe("Explanation");
  });

  it("preserves the frozen Deck marker and Audio assignment", async () => {
    const version = await upload();
    const before = await getDeck();

    await Super.Versions.publishVersion(version.slug);

    const after = await getDeck();

    expect(after.frozenAt).toEqual(before.frozenAt);
    expect(after.audioAssignedToId).toBe(teacher.id);
  });

  it("records a VersionPublished Event", async () => {
    const version = await upload();

    await Super.Versions.publishVersion(version.slug);

    const event = await db.events.findFirst({
      where: { name: "VersionPublished" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).audioSlug).toBe(version.slug);
    expect(JSON.parse(event.metadata).deckSlug).toBe("deck-001");
  });

  it("does not delete other Versions when publishing", async () => {
    const first = await upload();
    const second = await upload(12, 25);

    await Super.Versions.publishVersion(first.slug);

    expect(await db.audio.count()).toBe(2);
    expect((await getVersion(second.slug)).publishedAt).toBeNull();
  });

  it("allows Super to replace the primary Version explicitly", async () => {
    const first = await upload(8, 15);
    const second = await upload(12, 25);

    await Super.Versions.publishVersion(first.slug);
    const firstPublishedAt = (await getVersion(first.slug)).publishedAt;

    await Super.Versions.publishVersion(second.slug);

    const deck = await getDeck();
    const publishedBody = JSON.parse(deck.body);

    expect(deck.primaryAudioSlug).toBe(second.slug);
    expect(publishedBody.audio).toBe(second.fileName);
    expect(publishedBody.deck[1].end).toBe(25);
    expect((await getVersion(first.slug)).publishedAt).toEqual(firstPublishedAt);
    expect(await db.audio.count()).toBe(2);
  });

  it("rejects a Version without timings", async () => {
    const version = await upload();

    await db.audio.update({
      where: { slug: version.slug },
      data: { timings: null }
    });

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();

    expect((await getDeck()).primaryAudioSlug).toBeNull();
  });

  it("rejects a mismatched timing shell", async () => {
    const version = await upload();

    await changeTimings(version, timings => {
      timings.structureHash = "invalid-structure";
    });

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();
  });

  it("rejects a changed item structure", async () => {
    const version = await upload();

    await changeTimings(version, timings => {
      timings.deck[0].data[0].name = "different-item";
    });

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();
  });

  it("rejects a break in the serial slide timings", async () => {
    const version = await upload();

    await changeTimings(version, timings => {
      timings.deck[1].start = 10;
    });

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();
  });

  it("rejects invalid item timings", async () => {
    const version = await upload();

    await changeTimings(version, timings => {
      timings.deck[0].data[0].showAt = -1;
    });

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();
  });

  it("rejects publication while Retiming is assigned", async () => {
    const version = await upload();

    await Super.Teacher.assignRetiming(teacher.id, version.slug);

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();
  });

  it("rejects publication when the physical Audio file is missing", async () => {
    const version = await upload();

    rmSync(join(audioDir, version.fileName));

    await expect(
      Super.Versions.publishVersion(version.slug)
    ).rejects.toThrow();

    expect((await getDeck()).primaryAudioSlug).toBeNull();
  });

  it("allows new Versions after the Deck has been published", async () => {
    const first = await upload();

    await Super.Versions.publishVersion(first.slug);

    const second = await upload(18, 30);

    expect(await db.audio.count()).toBe(2);
    expect(second.publishedAt).toBeNull();
    expect((await getDeck()).primaryAudioSlug).toBe(first.slug);
  });

});