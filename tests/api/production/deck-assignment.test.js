import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ContentType, LibraryStatus, AdminRole } from "@prisma/client";

const directory = mkdtempSync(join(tmpdir(), "taleem-api-"));
const databasePath = join(directory, "test.db");
const previousDatabaseUrl = process.env.DATABASE_URL;

let db, Super;

const getDeck = slug => db.library.findUnique({ where: { slug } });
const eventCount = () => db.events.count();

beforeAll(async () => {
  process.env.DATABASE_URL = `file:${databasePath}`;

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));

  // Safety check before any database writes
  const databases = await db.$queryRaw`PRAGMA database_list`;

  if (!databases.some(d => d.name === "main" && d.file === databasePath))
    throw new Error("Unsafe test database connection");

  await db.admin.createMany({
    data: [
      { id: 1, email: "teacher1@test.local", password: "test" },
      { id: 2, email: "teacher2@test.local", password: "test" },
      { id: 3, email: "super@test.local", password: "test", role: AdminRole.SUPER_ADMIN },
      { id: 4, email: "inactive@test.local", password: "test", isActive: false }
    ]
  });

  await db.course.create({
    data: { slug: "test-course", title: "Test Course" }
  });

  await db.group.create({
    data: { courseSlug: "test-course", slug: "chapter-1", title: "Chapter 1" }
  });
}, 60000);

beforeEach(async () => {
  await db.events.deleteMany();
  await db.library.deleteMany();

  await db.library.createMany({
    data: ["deck-001", "deck-002", "deck-003"].map(slug => ({
      slug,
      title: slug,
      type: ContentType.PLAYER,
      courseSlug: "test-course",
      groupSlug: "chapter-1"
    }))
  });
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousDatabaseUrl;

  rmSync(directory, { recursive: true, force: true });
});

describe("Super.Teacher.assignDeck", () => {

  it("assigns a Deck to a Teacher", async () => {
    const result = await Super.Teacher.assignDeck(1, "deck-001");

    expect(result.count).toBe(1);
    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
  });

  it("assigns multiple Decks to the same Teacher", async () => {
    const result = await Super.Teacher.assignDeck(1, ["deck-001", "deck-002"]);

    expect(result.count).toBe(2);
    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
    expect((await getDeck("deck-002")).deckAssignedToId).toBe(1);
  });

  it("establishes the inverse AssignedDecks relationship", async () => {
    await Super.Teacher.assignDeck(1, ["deck-001", "deck-002"]);

    const teacher = await db.admin.findUnique({
      where: { id: 1 },
      include: { AssignedDecks: true }
    });

    expect(teacher.AssignedDecks).toHaveLength(2);
  });

  it("creates an Event for each assigned Deck", async () => {
    await Super.Teacher.assignDeck(1, ["deck-001", "deck-002"]);

    const events = await db.events.findMany({
      orderBy: { id: "asc" }
    });

    expect(events).toHaveLength(2);
    expect(events[0].type).toBe("PRODUCTION");
    expect(events[0].name).toBe("DeckAssigned");

    expect(JSON.parse(events[0].metadata)).toEqual({
      teacherId: 1,
      deckSlug: "deck-001"
    });
  });

  it("rejects a Deck already assigned to another Teacher", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(Super.Teacher.assignDeck(2, "deck-001")).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
    expect(await eventCount()).toBe(1);
  });

  it("rejects a frozen Deck", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { frozenAt: new Date() }
    });

    await expect(Super.Teacher.assignDeck(1, "deck-001")).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBeNull();
    expect(await eventCount()).toBe(0);
  });

  it("protects previously published Decks", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { status: LibraryStatus.PUBLISHED }
    });

    await expect(Super.Teacher.assignDeck(1, "deck-001")).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  it("rejects a nonexistent Teacher", async () => {
    await expect(Super.Teacher.assignDeck(999, "deck-001")).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  it("rejects an inactive Teacher", async () => {
    await expect(Super.Teacher.assignDeck(4, "deck-001")).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  it("rejects a nonexistent Deck", async () => {
    await expect(Super.Teacher.assignDeck(1, "missing-deck")).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  it("rejects a Library item that is not a Deck", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { type: ContentType.ARTICLE }
    });

    await expect(Super.Teacher.assignDeck(1, "deck-001")).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  it("allows Super to assign a Deck to himself", async () => {
    await Super.Teacher.assignDeck(3, "deck-001");

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(3);
  });

  it("rolls back the entire bulk assignment if one Deck is invalid", async () => {
    await expect(
      Super.Teacher.assignDeck(1, ["deck-001", "missing-deck"])
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBeNull();
    expect(await eventCount()).toBe(0);
  });

  it("rejects an empty Deck selection", async () => {
    await expect(Super.Teacher.assignDeck(1, [])).rejects.toThrow();

    expect(await eventCount()).toBe(0);
  });

  describe("Super.Teacher.getAssignedDecks", () => {

  it("returns all Decks assigned to a Teacher", async () => {
    await Super.Teacher.assignDeck(1, ["deck-001", "deck-002"]);

    const decks = await Super.Teacher.getAssignedDecks(1);

    expect(decks).toHaveLength(2);
    expect(decks.map(d => d.slug)).toEqual(
      expect.arrayContaining(["deck-001", "deck-002"])
    );
  });

  it("does not return another Teacher's AssignedDecks", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");
    await Super.Teacher.assignDeck(2, "deck-002");

    const decks = await Super.Teacher.getAssignedDecks(1);

    expect(decks).toHaveLength(1);
    expect(decks[0].slug).toBe("deck-001");
  });

  it("returns an empty list when Teacher has no assignments", async () => {
    expect(await Super.Teacher.getAssignedDecks(1)).toEqual([]);
  });

  it("excludes frozen Decks", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await db.library.update({
      where: { slug: "deck-001" },
      data: { frozenAt: new Date() }
    });

    expect(await Super.Teacher.getAssignedDecks(1)).toEqual([]);
  });

  it("rejects an invalid Teacher ID", async () => {
    await expect(Super.Teacher.getAssignedDecks()).rejects.toThrow();
  });

});
});