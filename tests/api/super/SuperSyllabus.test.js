import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Syllabus;
const PREFIX = `test-syllabus-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

let sequence = 0;
let course, group, teacher, student;

const BODY = {
  deck: [{ type: "bulletList", data: [] }]
};

async function makeDeck(input = {}) {
  return API.createDeck({
    slug: `${PREFIX}-${++sequence}`,
    title: "Test Deck",
    courseSlug: course.slug,
    groupSlug: group.slug,
    body: BODY,
    ...input
  });
}

beforeAll(async () => {
  if (!testDatabase) throw new Error("Tests must use test.db.");

  course = await API.createCourse({
    slug: PREFIX,
    title: "Test Course"
  });

  group = await API.createGroup({
    courseSlug: course.slug,
    slug: "test-group",
    title: "Test Group"
  });

  teacher = await Super.makeTeacher({
    email: `${PREFIX}-teacher@example.com`,
    password: "test-password"
  });

  student = await db.user.create({
    data: {
      email: `${PREFIX}-student@example.com`,
      password: "test-password"
    }
  });
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.events.deleteMany({ where: { metadata: { contains: PREFIX } } }),
    db.analyticsEvent.deleteMany({ where: { slug: filter } }),
    db.feedback.deleteMany({ where: { librarySlug: filter } }),
    db.audio.deleteMany({ where: { slug: filter } }),
    db.library.deleteMany({ where: { slug: filter } }),
    db.group.deleteMany({ where: { courseSlug: filter } }),
    db.course.deleteMany({ where: { slug: filter } }),
    db.admin.deleteMany({ where: { email: filter } }),
    db.user.deleteMany({ where: { email: filter } })
  ]);
});

describe("Super.Syllabus — Library management", () => {

  it("creates a Draft Deck", async () => {
    const deck = await makeDeck();

    expect(deck.type).toBe(ContentType.PLAYER);
    expect(deck.status).toBe(LibraryStatus.DRAFT);
    expect(deck.frozenAt).toBeNull();
    expect(deck.deckAssignedToId).toBeNull();
  });

  it("creates an empty Deck placeholder", async () => {
    const deck = await makeDeck({ body: null });

    expect(deck.body).toBeNull();
    expect(deck.status).toBe(LibraryStatus.DRAFT);
  });

  it("retrieves the full Deck body", async () => {
    const deck = await makeDeck();
    const result = await API.getDeck(deck.slug);

    expect(JSON.parse(result.body)).toEqual(BODY);
  });

  it("lists Decks with content flags", async () => {
    const deck = await makeDeck({
      narration: "Test narration"
    });

    const items = await API.getDecks({ courseSlug: course.slug });
    const result = items.find(item => item.slug === deck.slug);

    expect(result.hasDeck).toBe(true);
    expect(result.hasNarration).toBe(true);
    expect(result.hasAudio).toBe(false);
    expect(result.body).toBeUndefined();
    expect(result.narration).toBeUndefined();
  });

  it("filters Decks by tags", async () => {
    const tag = `${PREFIX}-sample`;
    const deck = await makeDeck({ tags: [tag] });

    const results = await API.getDecks({ tag });

    expect(results).toHaveLength(1);
    expect(results[0].slug).toBe(deck.slug);
  });

  it("filters Library items by content type", async () => {
    const item = await makeDeck({
      type: ContentType.ARTICLE,
      body: "Test article"
    });

    const results = await API.getDecks({
      courseSlug: course.slug,
      type: ContentType.ARTICLE
    });

    expect(results.some(r => r.slug === item.slug)).toBe(true);
    expect(results.every(r => r.type === ContentType.ARTICLE)).toBe(true);
  });

  it("rejects duplicate Library slugs", async () => {
    const deck = await makeDeck();

    await expect(makeDeck({ slug: deck.slug }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("rejects Deck creation in a nonexistent Group", async () => {
    await expect(makeDeck({ groupSlug: "missing-group" }))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects direct creation of a Published Deck", async () => {
    await expect(makeDeck({ status: LibraryStatus.PUBLISHED }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("updates Draft Deck content", async () => {
    const deck = await makeDeck();
    const body = { deck: [{ type: "titleAndText", data: [] }] };

    const result = await API.updateDeck(deck.slug, { body });

    expect(JSON.parse(result.body)).toEqual(body);
  });

  it("updates Deck metadata", async () => {
    const deck = await makeDeck();

    const result = await API.updateDeck(deck.slug, {
      title: "Updated Deck",
      tags: ["math", "math"],
      sortOrder: 5
    });

    expect(result.title).toBe("Updated Deck");
    expect(result.tags).toEqual(["math"]);
    expect(result.sortOrder).toBe(5);
  });

  it("blocks content changes to assigned Decks", async () => {
    const deck = await makeDeck();

    await Super.Teacher.assignDeck(teacher.id, deck.slug);

    await expect(API.updateDeck(deck.slug, {
      body: { deck: [] }
    })).rejects.toMatchObject({ status: 409 });
  });

  it("blocks content changes to frozen Decks", async () => {
    const deck = await makeDeck();
    await Super.Deck.freeze(deck.slug);

    await expect(API.updateDeck(deck.slug, {
      body: { deck: [] }
    })).rejects.toMatchObject({ status: 409 });

    expect(JSON.parse((await API.getDeck(deck.slug)).body)).toEqual(BODY);
  });

  it("allows metadata updates on frozen Decks", async () => {
    const deck = await makeDeck();
    await Super.Deck.freeze(deck.slug);

    const result = await API.updateDeck(deck.slug, {
      title: "Updated title"
    });

    expect(result.title).toBe("Updated title");
    expect(result.frozenAt).toBeInstanceOf(Date);
    expect(JSON.parse(result.body)).toEqual(BODY);
  });

  it("blocks direct publication through general Deck updates", async () => {
    const deck = await makeDeck();

    await expect(API.updateDeck(deck.slug, {
      status: LibraryStatus.PUBLISHED
    })).rejects.toMatchObject({ status: 409 });
  });

  it("allows Article publication", async () => {
    const article = await makeDeck({
      type: ContentType.ARTICLE,
      body: "Test article"
    });

    const result = await API.updateDeck(article.slug, {
      status: LibraryStatus.PUBLISHED
    });

    expect(result.status).toBe(LibraryStatus.PUBLISHED);
  });

  it("archives an unassigned Deck", async () => {
    const deck = await makeDeck();

    const result = await API.archiveDeck(deck.slug);

    expect(result.status).toBe(LibraryStatus.ARCHIVED);
    expect(JSON.parse(result.body)).toEqual(BODY);
  });

  it("blocks archiving a Deck with an outstanding assignment", async () => {
    const deck = await makeDeck();

    await Super.Teacher.assignDeck(teacher.id, deck.slug);

    await expect(API.archiveDeck(deck.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("blocks deletion of a frozen Deck", async () => {
    const deck = await makeDeck();
    await Super.Deck.freeze(deck.slug);

    await expect(API.deleteDeck(deck.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("blocks deletion when an Audio Version exists", async () => {
    const deck = await makeDeck();

    await db.audio.create({
      data: {
        slug: `${deck.slug}-1`,
        title: "Test Version",
        librarySlug: deck.slug
      }
    });

    await expect(API.deleteDeck(deck.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("blocks deletion when Student Feedback exists", async () => {
    const deck = await makeDeck();

    await db.feedback.create({
      data: {
        userId: student.id,
        librarySlug: deck.slug,
        courseSlug: course.slug,
        overallRating: 5,
        understanding: 5,
        visualPresentation: 5,
        teachingAudio: 5
      }
    });

    await expect(API.deleteDeck(deck.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("deletes an unused Draft Deck", async () => {
    const deck = await makeDeck();

    expect(await API.deleteDeck(deck.slug)).toEqual({ ok: true });

    await expect(API.getDeck(deck.slug))
      .rejects.toMatchObject({ status: 404 });
  });

});