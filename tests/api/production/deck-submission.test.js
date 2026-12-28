import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

let db, Super, Teacher, teacher1, teacher2, tempDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const deckSlug = "deck-001";

const body = {
  deck: [{ name: "slide-001", start: 0, end: 10, data: [] }]
};

async function getDeck() {
  return db.library.findUnique({ where: { slug: deckSlug } });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-submission-"));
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

  await db.course.create({
    data: { slug: "math", title: "Mathematics" }
  });

  await db.group.create({
    data: { courseSlug: "math", slug: "chapter-1", title: "Chapter 1" }
  });
}, 30000);

beforeEach(async () => {
  await db.events.deleteMany();
  await db.library.deleteMany();

  await db.library.create({
    data: {
      slug: deckSlug,
      title: "Test Deck",
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1"
    }
  });

  await Super.Teacher.assignDeck(teacher1.id, deckSlug);
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

async function submitDeck() {
  await Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body);
  await Teacher.AssignedDecks.markDeckReady(teacher1.id, deckSlug);
}

describe("Deck submission process", () => {

  it("allows Teacher to save an Assigned Deck", async () => {
    await Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body);
    expect(JSON.parse((await getDeck()).body)).toEqual(body);
  });

  it("rejects invalid Deck JSON", async () => {
    await expect(
      Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, "invalid")
    ).rejects.toThrow();
  });

  it("prevents another Teacher from editing the Deck", async () => {
    await expect(
      Teacher.AssignedDecks.saveDeck(teacher2.id, deckSlug, body)
    ).rejects.toThrow();
  });

  it("prevents submission of an empty Deck", async () => {
    await expect(
      Teacher.AssignedDecks.markDeckReady(teacher1.id, deckSlug)
    ).rejects.toThrow();
  });

  it("submits a Deck and records an Event", async () => {
    await submitDeck();

    const deck = await getDeck();
    expect(deck.submittedAt).toBeInstanceOf(Date);
    expect(deck.frozenAt).toBeNull();
    expect(deck.deckAssignedToId).toBe(teacher1.id);

    const event = await db.events.findFirst({
      where: { name: "DeckSubmitted" }
    });

    expect(event).not.toBeNull();
  });

  it("prevents another Teacher from submitting the Deck", async () => {
    await Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body);

    await expect(
      Teacher.AssignedDecks.markDeckReady(teacher2.id, deckSlug)
    ).rejects.toThrow();
  });

  it("prevents editing and resubmission while awaiting review", async () => {
    await submitDeck();

    await expect(
      Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body)
    ).rejects.toThrow();

    await expect(
      Teacher.AssignedDecks.markDeckReady(teacher1.id, deckSlug)
    ).rejects.toThrow();
  });

  it("makes a submitted Deck available for Super review", async () => {
    expect(await Super.Teacher.reviewDeck(deckSlug)).toBeNull();

    await submitDeck();

    const deck = await Super.Teacher.reviewDeck(deckSlug);
    expect(deck.slug).toBe(deckSlug);
    expect(deck.submittedAt).not.toBeNull();
  });

  it("returns a Deck to the same Teacher", async () => {
    await submitDeck();
    await Super.Teacher.sendBackDeck(deckSlug);

    const deck = await getDeck();
    expect(deck.submittedAt).toBeNull();
    expect(deck.frozenAt).toBeNull();
    expect(deck.deckAssignedToId).toBe(teacher1.id);
    expect(JSON.parse(deck.body)).toEqual(body);
  });

  it("prevents acceptance or return before submission", async () => {
    await expect(
      Super.Teacher.acceptDeck(deckSlug)
    ).rejects.toThrow();

    await expect(
      Super.Teacher.sendBackDeck(deckSlug)
    ).rejects.toThrow();
  });

  it("allows Teacher to revise and resubmit a returned Deck", async () => {
    await submitDeck();
    await Super.Teacher.sendBackDeck(deckSlug);

    const revisedBody = { ...body, name: "Revised Deck" };

    await Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, revisedBody);
    await Teacher.AssignedDecks.markDeckReady(teacher1.id, deckSlug);

    const deck = await getDeck();
    expect(JSON.parse(deck.body)).toEqual(revisedBody);
    expect(deck.submittedAt).not.toBeNull();
  });

  it("freezes an accepted Deck and completes its assignment", async () => {
    await submitDeck();
    await Super.Teacher.acceptDeck(deckSlug);

    const deck = await getDeck();
    expect(deck.frozenAt).toBeInstanceOf(Date);
    expect(deck.submittedAt).toBeNull();
    expect(deck.deckAssignedToId).toBeNull();
    expect(JSON.parse(deck.body)).toEqual(body);

    const event = await db.events.findFirst({
      where: { name: "DeckAccepted" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).teacherId).toBe(teacher1.id);
  });

  it("protects an accepted Deck from editing, submission and assignment", async () => {
    await submitDeck();
    await Super.Teacher.acceptDeck(deckSlug);

    await expect(
      Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body)
    ).rejects.toThrow();

    await expect(
      Teacher.AssignedDecks.markDeckReady(teacher1.id, deckSlug)
    ).rejects.toThrow();

    await expect(
      Super.Teacher.assignDeck(teacher2.id, deckSlug)
    ).rejects.toThrow();

    expect(await Super.Teacher.getAssignedDecks(teacher1.id)).toEqual([]);
  });

  it("clears submission on unassignment without losing Deck content", async () => {
    await submitDeck();
    await Super.Teacher.unassignDeck(teacher1.id, deckSlug);

    const deck = await getDeck();
    expect(deck.deckAssignedToId).toBeNull();
    expect(deck.submittedAt).toBeNull();
    expect(JSON.parse(deck.body)).toEqual(body);
  });

  it("clears submission on reassignment and allows the new Teacher to edit", async () => {
    await submitDeck();
    await Super.Teacher.reassignDeck(teacher1.id, teacher2.id, deckSlug);

    const deck = await getDeck();
    expect(deck.deckAssignedToId).toBe(teacher2.id);
    expect(deck.submittedAt).toBeNull();

    await Teacher.AssignedDecks.saveDeck(teacher2.id, deckSlug, body);

    await expect(
      Teacher.AssignedDecks.saveDeck(teacher1.id, deckSlug, body)
    ).rejects.toThrow();
  });

});