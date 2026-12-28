import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

let db, Super, teacher, tempDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [
    {
      type: "titleAndText", start: 0, end: 10,
      data: [{ name: "title", content: "Mathematics", showAt: 0 }]
    }
  ]
};

async function getDeck() {
  return db.library.findUnique({ where: { slug: "deck-001" } });
}

async function updateDeck(data) {
  return db.library.update({
    where: { slug: "deck-001" },
    data
  });
}

async function createVersion(data = {}) {
  return db.audio.create({
    data: {
      slug: "version-001",
      title: "Test Version",
      librarySlug: "deck-001",
      uploadedById: teacher.id,
      ...data
    }
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-deck-freezing-"));
  const databasePath = join(tempDir, "test.db");
  process.env.DATABASE_URL = `file:${databasePath}`;

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ default: db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));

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

  await db.library.create({
    data: {
      slug: "deck-001",
      title: "Test Deck",
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1",
      body: JSON.stringify(body)
    }
  });
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Super.Deck.freeze", () => {

  it("freezes an unassigned Deck", async () => {
    await Super.Deck.freeze("deck-001");

    const deck = await getDeck();

    expect(deck.frozenAt).toBeInstanceOf(Date);
    expect(deck.status).toBe("DRAFT");
    expect(JSON.parse(deck.body)).toEqual(body);
  });

  it("records a DeckFrozen Event", async () => {
    await Super.Deck.freeze("deck-001");

    const event = await db.events.findFirst({
      where: { name: "DeckFrozen" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).deckSlug).toBe("deck-001");
  });

  it("prevents Deck assignment after freezing", async () => {
    await Super.Deck.freeze("deck-001");

    await expect(
      Super.Teacher.assignDeck(teacher.id, "deck-001")
    ).rejects.toThrow();
  });

  it("allows Audio assignment after freezing", async () => {
    await Super.Deck.freeze("deck-001");
    await Super.Teacher.assignAudio(teacher.id, "deck-001");

    expect((await getDeck()).audioAssignedToId).toBe(teacher.id);
  });

  it("rejects direct freezing of an Assigned Deck", async () => {
    await Super.Teacher.assignDeck(teacher.id, "deck-001");

    await expect(
      Super.Deck.freeze("deck-001")
    ).rejects.toThrow();

    expect((await getDeck()).frozenAt).toBeNull();
  });

  it("rejects freezing an already frozen Deck", async () => {
    await Super.Deck.freeze("deck-001");

    const before = await getDeck();

    await expect(
      Super.Deck.freeze("deck-001")
    ).rejects.toThrow();

    expect((await getDeck()).frozenAt).toEqual(before.frozenAt);
  });

  it("rejects an empty Deck", async () => {
    await updateDeck({ body: JSON.stringify({ deck: [] }) });

    await expect(
      Super.Deck.freeze("deck-001")
    ).rejects.toThrow();
  });

  it("rejects invalid Deck JSON", async () => {
    await updateDeck({ body: "invalid-json" });

    await expect(
      Super.Deck.freeze("deck-001")
    ).rejects.toThrow();
  });

  it("rejects freezing a non-Deck Library item", async () => {
    await updateDeck({ type: "ARTICLE" });

    await expect(
      Super.Deck.freeze("deck-001")
    ).rejects.toThrow();
  });

  it("rejects freezing a nonexistent Deck", async () => {
    await expect(
      Super.Deck.freeze("missing-deck")
    ).rejects.toThrow();
  });

});

describe("Super.Deck.unfreeze", () => {

  it("unfreezes a Deck without dependent artifacts", async () => {
    await Super.Deck.freeze("deck-001");

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(true);
    expect((await getDeck()).frozenAt).toBeNull();
    expect(JSON.parse((await getDeck()).body)).toEqual(body);
  });

  it("records a DeckUnfrozen Event", async () => {
    await Super.Deck.freeze("deck-001");
    await Super.Deck.unfreeze("deck-001");

    const event = await db.events.findFirst({
      where: { name: "DeckUnfrozen" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).deckSlug).toBe("deck-001");
  });

  it("allows Deck assignment after unfreezing", async () => {
    await Super.Deck.freeze("deck-001");
    await Super.Deck.unfreeze("deck-001");
    await Super.Teacher.assignDeck(teacher.id, "deck-001");

    expect((await getDeck()).deckAssignedToId).toBe(teacher.id);
  });

  it("blocks unfreezing when the Deck has dependent Versions", async () => {
    await Super.Deck.freeze("deck-001");
    await createVersion();

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(false);
    expect(result.Versions).toHaveLength(1);
    expect(result.Versions[0].slug).toBe("version-001");
    expect((await getDeck()).frozenAt).not.toBeNull();
    expect(await db.audio.count()).toBe(1);
  });

  it("blocks unfreezing when an Audio assignment exists", async () => {
    await Super.Deck.freeze("deck-001");
    await Super.Teacher.assignAudio(teacher.id, "deck-001");

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(false);
    expect(result.audioAssignedToId).toBe(teacher.id);
    expect((await getDeck()).frozenAt).not.toBeNull();
  });

  it("allows unfreezing after the Audio assignment is removed", async () => {
    await Super.Deck.freeze("deck-001");
    await Super.Teacher.assignAudio(teacher.id, "deck-001");
    await Super.Teacher.unassignAudio(teacher.id, "deck-001");

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(true);
    expect((await getDeck()).frozenAt).toBeNull();
  });

  it("protects a Deck with a primary Version", async () => {
    await Super.Deck.freeze("deck-001");
    await createVersion({ publishedAt: new Date() });

    await updateDeck({
      primaryAudioSlug: "version-001",
      status: "PUBLISHED"
    });

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(false);
    expect(result.primaryAudioSlug).toBe("version-001");
    expect((await getDeck()).frozenAt).not.toBeNull();
  });

  it("protects legacy Audio references inside the Deck body", async () => {
    await Super.Deck.freeze("deck-001");

    await updateDeck({
      body: JSON.stringify({ ...body, audio: "legacy-audio.opus" })
    });

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(false);
    expect(result.bodyAudio).toBe("legacy-audio.opus");
  });

  it("protects a published Deck even without an Audio relationship", async () => {
    await Super.Deck.freeze("deck-001");
    await updateDeck({ status: "PUBLISHED" });

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(false);
    expect((await getDeck()).frozenAt).not.toBeNull();
  });

  it("allows unfreezing after dependent Versions are explicitly deleted", async () => {
    await Super.Deck.freeze("deck-001");
    await createVersion();

    const blocked = await Super.Deck.unfreeze("deck-001");
    expect(blocked.unfrozen).toBe(false);

    await Super.Versions.deleteVersion("version-001");

    const result = await Super.Deck.unfreeze("deck-001");

    expect(result.unfrozen).toBe(true);
    expect((await getDeck()).frozenAt).toBeNull();
    expect(await db.audio.count()).toBe(0);
  });

  it("rejects unfreezing a Deck that is not frozen", async () => {
    await expect(
      Super.Deck.unfreeze("deck-001")
    ).rejects.toThrow();
  });

});