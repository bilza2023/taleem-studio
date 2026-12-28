import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

let db, Super, Teacher, teacher1, teacher2, inactiveTeacher, superAdmin, tempDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [{ type: "titleAndText", start: 0, end: 10, data: [] }]
};

async function createDeck(slug, data = {}) {
  return db.library.create({
    data: {
      slug,
      title: slug,
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1",
      body: JSON.stringify(body),
      frozenAt: new Date(),
      ...data
    }
  });
}

async function getDeck(slug = "deck-001") {
  return db.library.findUnique({ where: { slug } });
}

async function createVersion(slug, uploadedById, data = {}) {
  return db.audio.create({
    data: {
      slug,
      title: slug,
      fileName: `${slug}.opus`,
      librarySlug: "deck-001",
      uploadedById,
      ...data
    }
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-audio-assignment-"));
  const databasePath = join(tempDir, "test.db");
  process.env.DATABASE_URL = `file:${databasePath}`;

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ default: db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));
  ({ Teacher } = await import("../../../src/lib/server/taleem-backend/teacher/Teacher.js"));

  const databases = await db.$queryRaw`PRAGMA database_list`;

  if (!databases.some(d => d.file === databasePath))
    throw new Error("Unsafe test database");

  teacher1 = await db.admin.create({
    data: { email: "teacher1@test.com", password: "test" }
  });

  teacher2 = await db.admin.create({
    data: { email: "teacher2@test.com", password: "test" }
  });

  inactiveTeacher = await db.admin.create({
    data: {
      email: "inactive@test.com",
      password: "test",
      isActive: false
    }
  });

  superAdmin = await db.admin.create({
    data: {
      email: "super@test.com",
      password: "test",
      role: "SUPER_ADMIN"
    }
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

  await createDeck("deck-001");
  await createDeck("deck-002");
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Super.Teacher Audio assignment", () => {

  it("assigns a frozen Deck for Audio", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    const deck = await getDeck();

    expect(deck.audioAssignedToId).toBe(teacher1.id);
    expect(deck.showExistingVersions).toBe(false);
    expect(deck.frozenAt).not.toBeNull();
  });

  it("assigns multiple Decks to a Teacher", async () => {
    const result = await Super.Teacher.assignAudio(
      teacher1.id, ["deck-001", "deck-002"]
    );

    expect(result.count).toBe(2);
    expect((await getDeck("deck-002")).audioAssignedToId).toBe(teacher1.id);
  });

  it("establishes the inverse AssignedAudios relationship", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    const teacher = await db.admin.findUnique({
      where: { id: teacher1.id },
      include: { AssignedAudios: true }
    });

    expect(teacher.AssignedAudios).toHaveLength(1);
    expect(teacher.AssignedAudios[0].slug).toBe("deck-001");
  });

  it("records an Event for each Audio assignment", async () => {
    await Super.Teacher.assignAudio(
      teacher1.id, ["deck-001", "deck-002"], true
    );

    const events = await db.events.findMany({
      where: { name: "AudioAssigned" }
    });

    expect(events).toHaveLength(2);
    expect(JSON.parse(events[0].metadata).teacherId).toBe(teacher1.id);
    expect(JSON.parse(events[0].metadata).showExistingVersions).toBe(true);
  });

  it("rejects an unfrozen Deck", async () => {
    await createDeck("draft-deck", { frozenAt: null });

    await expect(
      Super.Teacher.assignAudio(teacher1.id, "draft-deck")
    ).rejects.toThrow();
  });

  it("rejects a Deck already assigned for Audio", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    await expect(
      Super.Teacher.assignAudio(teacher2.id, "deck-001")
    ).rejects.toThrow();

    expect((await getDeck()).audioAssignedToId).toBe(teacher1.id);
  });

  it("allows Audio assignment on a published frozen Deck", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { status: "PUBLISHED" }
    });

    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    expect((await getDeck()).audioAssignedToId).toBe(teacher1.id);
    expect((await getDeck()).status).toBe("PUBLISHED");
  });

  it("rejects a nonexistent Teacher", async () => {
    await expect(
      Super.Teacher.assignAudio(999999, "deck-001")
    ).rejects.toThrow();
  });

  it("rejects an inactive Teacher", async () => {
    await expect(
      Super.Teacher.assignAudio(inactiveTeacher.id, "deck-001")
    ).rejects.toThrow();
  });

  it("rejects a nonexistent Deck", async () => {
    await expect(
      Super.Teacher.assignAudio(teacher1.id, "missing-deck")
    ).rejects.toThrow();
  });

  it("rejects a Library item that is not a Deck", async () => {
    await createDeck("article-001", { type: "ARTICLE" });

    await expect(
      Super.Teacher.assignAudio(teacher1.id, "article-001")
    ).rejects.toThrow();
  });

  it("allows Super to assign Audio to himself", async () => {
    await Super.Teacher.assignAudio(superAdmin.id, "deck-001");

    expect((await getDeck()).audioAssignedToId).toBe(superAdmin.id);
  });

  it("rolls back bulk assignment if one Deck is invalid", async () => {
    await expect(
      Super.Teacher.assignAudio(teacher1.id, ["deck-001", "missing"])
    ).rejects.toThrow();

    expect((await getDeck()).audioAssignedToId).toBeNull();
    expect(await db.events.count()).toBe(0);
  });

  it("rejects an empty selection", async () => {
    await expect(
      Super.Teacher.assignAudio(teacher1.id, [])
    ).rejects.toThrow();
  });

  it("rejects an invalid Version visibility option", async () => {
    await expect(
      Super.Teacher.assignAudio(teacher1.id, "deck-001", "yes")
    ).rejects.toThrow();
  });

  it("returns only the selected Teacher's AssignedAudios", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");
    await Super.Teacher.assignAudio(teacher2.id, "deck-002");

    const decks = await Super.Teacher.getAssignedAudios(teacher1.id);

    expect(decks.map(d => d.slug)).toEqual(["deck-001"]);
  });

  it("unassigns Audio without deleting existing Versions", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001", true);
    await createVersion("version-001", teacher1.id);

    await Super.Teacher.unassignAudio(teacher1.id, "deck-001");

    const deck = await getDeck();

    expect(deck.audioAssignedToId).toBeNull();
    expect(deck.showExistingVersions).toBe(false);
    expect(deck.frozenAt).not.toBeNull();
    expect(await db.audio.count()).toBe(1);

    expect(await db.events.count({
      where: { name: "AudioUnassigned" }
    })).toBe(1);
  });

  it("rejects unassignment from the wrong Teacher", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    await expect(
      Super.Teacher.unassignAudio(teacher2.id, "deck-001")
    ).rejects.toThrow();
  });

  it("allows assignment to another Teacher after unassignment", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");
    await Super.Teacher.unassignAudio(teacher1.id, "deck-001");
    await Super.Teacher.assignAudio(teacher2.id, "deck-001", true);

    const deck = await getDeck();

    expect(deck.audioAssignedToId).toBe(teacher2.id);
    expect(deck.showExistingVersions).toBe(true);
  });

});

describe("Teacher.AssignedAudios", () => {

  it("lists only the Teacher's AssignedAudios", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");
    await Super.Teacher.assignAudio(teacher2.id, "deck-002");

    const decks = await Teacher.AssignedAudios.list(teacher1.id);

    expect(decks.map(d => d.slug)).toEqual(["deck-001"]);
  });

  it("allows Teacher to open their Audio assignment", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    const deck = await Teacher.AssignedAudios.get(teacher1.id, "deck-001");

    expect(deck.slug).toBe("deck-001");
  });

  it("prevents access to another Teacher's Audio assignment", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001");

    expect(
      await Teacher.AssignedAudios.get(teacher2.id, "deck-001")
    ).toBeNull();
  });

  it("shows only own Versions when existing Versions are hidden", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001", false);

    await createVersion("own-version", teacher1.id);
    await createVersion("other-version", teacher2.id);

    const deck = await Teacher.AssignedAudios.get(teacher1.id, "deck-001");

    expect(deck.Versions.map(v => v.slug)).toEqual(["own-version"]);
  });

  it("shows existing Versions when permitted by Super", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001", true);

    await createVersion("own-version", teacher1.id);
    await createVersion("other-version", teacher2.id);

    const deck = await Teacher.AssignedAudios.get(teacher1.id, "deck-001");

    expect(deck.Versions).toHaveLength(2);
  });

  it("does not expose a hidden primary Audio reference", async () => {
    await Super.Teacher.assignAudio(teacher1.id, "deck-001", false);

    const primary = await createVersion("old-primary", teacher2.id, {
      publishedAt: new Date()
    });

    await db.library.update({
      where: { slug: "deck-001" },
      data: {
        primaryAudioSlug: primary.slug,
        body: JSON.stringify({ ...body, audio: primary.fileName }),
        status: "PUBLISHED"
      }
    });

    const deck = await Teacher.AssignedAudios.get(teacher1.id, "deck-001");

    expect(deck.primaryAudioSlug).toBeNull();
    expect(JSON.parse(deck.body).audio).toBeUndefined();
    expect(deck.Versions).toEqual([]);

    expect((await getDeck()).primaryAudioSlug).toBe(primary.slug);
  });

});