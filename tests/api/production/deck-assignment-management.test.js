import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ContentType, AdminRole } from "@prisma/client";

const directory = mkdtempSync(join(tmpdir(), "taleem-assignment-"));
const databasePath = join(directory, "test.db");
const previousDatabaseUrl = process.env.DATABASE_URL;

let db, Super, Teacher;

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
  ({ Teacher } = await import("../../../src/lib/server/taleem-backend/teacher/Teacher.js"));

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

describe("Super.Teacher.unassignDeck", () => {

  it("removes an assignment and preserves Deck content", async () => {
    const body = JSON.stringify({ deck: [] });

    await db.library.update({
      where: { slug: "deck-001" },
      data: { body }
    });

    await Super.Teacher.assignDeck(1, "deck-001");
    await Super.Teacher.unassignDeck(1, "deck-001");

    const deck = await getDeck("deck-001");

    expect(deck.deckAssignedToId).toBeNull();
    expect(deck.body).toBe(body);

    const event = await db.events.findFirst({
      where: { name: "DeckUnassigned" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata)).toEqual({
      teacherId: 1, deckSlug: "deck-001"
    });
  });

  it("unassigns multiple Decks", async () => {
    await Super.Teacher.assignDeck(1, ["deck-001", "deck-002"]);
    await Super.Teacher.unassignDeck(1, ["deck-001", "deck-002"]);

    expect(await Super.Teacher.getAssignedDecks(1)).toEqual([]);
    expect(await eventCount()).toBe(4);
  });

  it("rejects unassignment from the wrong Teacher", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.unassignDeck(2, "deck-001")
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
    expect(await eventCount()).toBe(1);
  });

  it("rejects unassignment of a frozen Deck", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await db.library.update({
      where: { slug: "deck-001" },
      data: { frozenAt: new Date() }
    });

    await expect(
      Super.Teacher.unassignDeck(1, "deck-001")
    ).rejects.toThrow();
  });

  it("rolls back invalid bulk unassignment", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.unassignDeck(1, ["deck-001", "deck-002"])
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
    expect(await eventCount()).toBe(1);
  });

});

describe("Super.Teacher.reassignDeck", () => {

  it("transfers a Deck and records the Event", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");
    await Super.Teacher.reassignDeck(1, 2, "deck-001");

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(2);
    expect(await Super.Teacher.getAssignedDecks(1)).toEqual([]);
    expect(await Super.Teacher.getAssignedDecks(2)).toHaveLength(1);

    const event = await db.events.findFirst({
      where: { name: "DeckReassigned" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata)).toEqual({
      fromTeacherId: 1,
      toTeacherId: 2,
      deckSlug: "deck-001"
    });
  });

  it("rejects transfer to an inactive Teacher", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.reassignDeck(1, 4, "deck-001")
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
  });

  it("rejects transfer from the wrong Teacher", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.reassignDeck(2, 3, "deck-001")
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
  });

  it("rejects reassignment to the same Teacher", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.reassignDeck(1, 1, "deck-001")
    ).rejects.toThrow();

    expect(await eventCount()).toBe(1);
  });

  it("rolls back an invalid bulk transfer", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await expect(
      Super.Teacher.reassignDeck(1, 2, ["deck-001", "deck-002"])
    ).rejects.toThrow();

    expect((await getDeck("deck-001")).deckAssignedToId).toBe(1);
    expect(await eventCount()).toBe(1);
  });

});

describe("Teacher.AssignedDecks", () => {

  it("lists only the Teacher's own AssignedDecks", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");
    await Super.Teacher.assignDeck(2, "deck-002");

    const decks = await Teacher.AssignedDecks.list(1);

    expect(decks).toHaveLength(1);
    expect(decks[0].slug).toBe("deck-001");
  });

  it("opens an assigned Deck and excludes another Teacher's Deck", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    expect(await Teacher.AssignedDecks.get(1, "deck-001"))
      .toMatchObject({ slug: "deck-001" });

    expect(await Teacher.AssignedDecks.get(2, "deck-001")).toBeNull();
  });

  it("excludes frozen Decks", async () => {
    await Super.Teacher.assignDeck(1, "deck-001");

    await db.library.update({
      where: { slug: "deck-001" },
      data: { frozenAt: new Date() }
    });

    expect(await Teacher.AssignedDecks.list(1)).toEqual([]);
    expect(await Teacher.AssignedDecks.get(1, "deck-001")).toBeNull();
  });

  it("rejects invalid Teacher IDs", async () => {
    await expect(Teacher.AssignedDecks.list()).rejects.toThrow();
    await expect(Teacher.AssignedDecks.get(null, "deck-001")).rejects.toThrow();
  });

});