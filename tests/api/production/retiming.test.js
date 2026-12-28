import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import { mkdtempSync, rmSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { File } from "node:buffer";
import { execFileSync } from "node:child_process";

const testConfig = vi.hoisted(() => ({ contentDir: null }));

vi.mock("../../../src/lib/config.js", () => ({
  config: testConfig
}));

let db, Super, Teacher, uploader, retimer, tempDir, audioDir, version, shell;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [
    {
      type: "titleAndText", start: 0, end: 10,
      data: [{ name: "title", content: "Introduction", showAt: 0 }]
    },
    {
      type: "eq", start: 10, end: 20,
      data: [{
        name: "line", type: "math", content: "x=2", showAt: 10,
        spItems: [{ name: "spText", content: "Explanation", showAt: 12 }]
      }]
    }
  ]
};

async function getDeck() {
  return db.library.findUnique({ where: { slug: "deck-001" } });
}

async function getVersion() {
  return db.audio.findUnique({ where: { slug: version.slug } });
}

function revisedTimings() {
  const timings = structuredClone(shell);

  timings.deck[0].end = 15;
  timings.deck[0].data[0].showAt = 2;

  timings.deck[1].start = 15;
  timings.deck[1].end = 30;
  timings.deck[1].data[0].showAt = 16;
  timings.deck[1].data[0].spItems[0].showAt = 18;

  return timings;
}

async function saveTimings(timings = revisedTimings()) {
  return Teacher.AssignedRetimings.saveTimings(
    retimer.id, version.slug, timings
  );
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-retiming-"));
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

  uploader = await db.admin.create({
    data: { email: "uploader@test.com", password: "test" }
  });

  retimer = await db.admin.create({
    data: { email: "retimer@test.com", password: "test" }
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

  await Super.Teacher.assignAudio(uploader.id, "deck-001");

  shell = await Teacher.Versions.getTimingShell(uploader.id, "deck-001");

  version = await Teacher.Versions.uploadVersion(uploader.id, "deck-001", {
    title: "Original Version",
    file: new File(["original-audio"], "recording.opus", { type: "audio/ogg" }),
    timings: shell
  });

  await Super.Teacher.assignRetiming(retimer.id, version.slug);
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Teacher.AssignedRetimings.saveTimings", () => {

  it("saves new timings in the existing Audio record", async () => {
    await saveTimings();

    const updated = await getVersion();
    const timings = JSON.parse(updated.timings);

    expect(timings.deck[0].end).toBe(15);
    expect(timings.deck[1].start).toBe(15);
    expect(timings.deck[1].end).toBe(30);
    expect(await db.audio.count()).toBe(1);
  });

  it("saves nested side panel item timings", async () => {
    await saveTimings();

    const timings = JSON.parse((await getVersion()).timings);

    expect(timings.deck[1].data[0].showAt).toBe(16);
    expect(timings.deck[1].data[0].spItems[0].showAt).toBe(18);
  });

  it("records the retiming Teacher without changing the original uploader", async () => {
    await saveTimings();

    const updated = await getVersion();

    expect(updated.retimedById).toBe(retimer.id);
    expect(updated.retimedAt).toBeInstanceOf(Date);
    expect(updated.uploadedById).toBe(uploader.id);
  });

  it("does not modify the original Audio file", async () => {
    const filePath = join(audioDir, version.fileName);
    const before = readFileSync(filePath);

    await saveTimings();

    expect(readFileSync(filePath)).toEqual(before);
    expect((await getVersion()).fileName).toBe(version.fileName);
  });

  it("does not modify the original Deck", async () => {
    const before = await getDeck();

    await saveTimings();

    const after = await getDeck();

    expect(after.body).toBe(before.body);
    expect(after.frozenAt).toEqual(before.frozenAt);
    expect(after.primaryAudioSlug).toBeNull();
    expect(after.status).toBe("DRAFT");
  });

  it("completes the Retiming assignment after saving", async () => {
    await saveTimings();

    expect((await getVersion()).retimingAssignedToId).toBeNull();

    expect(await Teacher.AssignedRetimings.list(retimer.id)).toEqual([]);
    expect(await Super.Teacher.getAssignedRetimings(retimer.id)).toEqual([]);
  });

  it("makes the retimed Version available for fresh Super review", async () => {
    await Super.Versions.markVersionViewed(version.slug, "Needs Retiming");

    expect((await getVersion()).viewedAt).not.toBeNull();

    await saveTimings();

    expect((await getVersion()).viewedAt).toBeNull();
    expect((await getVersion()).publishedAt).toBeNull();
  });

  it("records a VersionRetimed Event", async () => {
    await saveTimings();

    const event = await db.events.findFirst({
      where: { name: "VersionRetimed" }
    });

    expect(event).not.toBeNull();

    const metadata = JSON.parse(event.metadata);

    expect(metadata.teacherId).toBe(retimer.id);
    expect(metadata.audioSlug).toBe(version.slug);
    expect(metadata.deckSlug).toBe("deck-001");
  });

  it("allows timing an Audio Version that had no saved timings", async () => {
    await db.audio.update({
      where: { slug: version.slug },
      data: { timings: null }
    });

    await saveTimings();

    expect((await getVersion()).timings).not.toBeNull();
  });

  it("prevents the original uploader from retiming without assignment", async () => {
    await expect(
      Teacher.AssignedRetimings.saveTimings(
        uploader.id, version.slug, revisedTimings()
      )
    ).rejects.toThrow();
  });

  it("prevents another save after the assignment is completed", async () => {
    await saveTimings();

    await expect(saveTimings()).rejects.toThrow();
  });

  it("allows further Retiming when Super explicitly reassigns the Version", async () => {
    await saveTimings();
    await Super.Teacher.assignRetiming(retimer.id, version.slug);

    const timings = revisedTimings();
    timings.deck[1].end = 40;

    await saveTimings(timings);

    expect(JSON.parse((await getVersion()).timings).deck[1].end).toBe(40);
  });

  it("rejects a timing shell belonging to another Deck", async () => {
    const timings = revisedTimings();
    timings.deckSlug = "another-deck";

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects a timing shell with a different structure hash", async () => {
    const timings = revisedTimings();
    timings.structureHash = "invalid-structure";

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects missing slides", async () => {
    const timings = revisedTimings();
    timings.deck.pop();

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects changed slide types", async () => {
    const timings = revisedTimings();
    timings.deck[0].type = "different-type";

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects additional items", async () => {
    const timings = revisedTimings();
    timings.deck[0].data.push({ name: "text", showAt: 3 });

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects changes to side panel structure", async () => {
    const timings = revisedTimings();
    timings.deck[1].data[0].spItems = [];

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("rejects noncontinuous slide timings without completing the assignment", async () => {
    const before = await getVersion();

    const timings = revisedTimings();
    timings.deck[1].start = 18;

    await expect(saveTimings(timings)).rejects.toThrow();

    const after = await getVersion();

    expect(after.timings).toBe(before.timings);
    expect(after.retimingAssignedToId).toBe(retimer.id);
  });

  it("rejects invalid negative item timings", async () => {
    const timings = revisedTimings();
    timings.deck[0].data[0].showAt = -5;

    await expect(saveTimings(timings)).rejects.toThrow();
  });

  it("protects previously published Versions from Retiming", async () => {
    await db.audio.update({
      where: { slug: version.slug },
      data: { publishedAt: new Date() }
    });

    await expect(saveTimings()).rejects.toThrow();
  });

  it("publishes the revised timings only through explicit publication", async () => {
    await saveTimings();

    expect((await getDeck()).status).toBe("DRAFT");
    expect(JSON.parse((await getDeck()).body).deck[1].end).toBe(20);

    await Super.Versions.publishVersion(version.slug);

    const deck = await getDeck();
    const publishedBody = JSON.parse(deck.body);

    expect(deck.primaryAudioSlug).toBe(version.slug);
    expect(deck.status).toBe("PUBLISHED");
    expect(publishedBody.deck[1].end).toBe(30);
    expect(publishedBody.deck[1].data[0].spItems[0].showAt).toBe(18);
  });

});