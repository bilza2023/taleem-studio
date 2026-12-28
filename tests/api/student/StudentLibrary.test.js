import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType, CourseAccess, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { StudentLibrary } from "../../../src/lib/server/taleem-backend/student/studentLibrary/StudentLibrary.js";

const prefix = `test-student-library-${randomUUID()}`;
let subscriber, nonSubscriber;

const ids = {
  deck: `${prefix}-deck`,
  article: `${prefix}-article`,
  mcq: `${prefix}-mcq`,
  draft: `${prefix}-draft`,
  sample: `${prefix}-sample`
};

beforeAll(async () => {
  subscriber = await db.user.create({
    data: { email: `${prefix}-paid@test.com`, password: "test-password" }
  });

  nonSubscriber = await db.user.create({
    data: { email: `${prefix}-free@test.com`, password: "test-password" }
  });

  await db.course.create({
    data: { slug: prefix, title: "Paid Course", access: CourseAccess.SUBSCRIPTION }
  });

  await db.group.create({
    data: { courseSlug: prefix, slug: "chapter", title: "Chapter" }
  });

  const common = {
    courseSlug: prefix, groupSlug: "chapter",
    status: LibraryStatus.PUBLISHED, body: '{"content":true}'
  };

  await db.library.createMany({
    data: [
      { ...common, slug: ids.deck, title: "Deck", type: ContentType.PLAYER },
      { ...common, slug: ids.article, title: "Article", type: ContentType.ARTICLE },
      { ...common, slug: ids.mcq, title: "MCQ", type: ContentType.MCQ },
      {
        ...common, slug: ids.draft, title: "Draft",
        type: ContentType.PLAYER, status: LibraryStatus.DRAFT
      },
      {
        ...common, slug: ids.sample, title: "Sample",
        type: ContentType.PLAYER, tags: '["pinned"]'
      }
    ]
  });

  await db.subscription.create({
    data: {
      userId: subscriber.id, courseSlug: prefix,
      startsAt: new Date(Date.now() - 86400000),
      endsAt: new Date(Date.now() + 86400000)
    }
  });
});

afterAll(async () => {
  await db.subscription.deleteMany({ where: { courseSlug: prefix } });
  await db.library.deleteMany({ where: { courseSlug: prefix } });
  await db.group.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("StudentLibrary", () => {
  it("returns a subscribed Student's Deck", async () => {
    const result = await StudentLibrary.getDeck(subscriber.id, ids.deck);
    expect(result.slug).toBe(ids.deck);
    expect(result.type).toBe(ContentType.PLAYER);
    expect(result.body).toBe('{"content":true}');
  });

  it("returns an Article", async () => {
    const result = await StudentLibrary.getArticle(subscriber.id, ids.article);
    expect(result.type).toBe(ContentType.ARTICLE);
  });

  it("returns MCQ content", async () => {
    const result = await StudentLibrary.getMCQ(subscriber.id, ids.mcq);
    expect(result.type).toBe(ContentType.MCQ);
  });

  it("rejects an Article requested as a Deck", async () => {
    await expect(StudentLibrary.getDeck(subscriber.id, ids.article))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects a Deck requested as an MCQ", async () => {
    await expect(StudentLibrary.getMCQ(subscriber.id, ids.deck))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects paid content without a subscription", async () => {
    await expect(StudentLibrary.getDeck(nonSubscriber.id, ids.deck))
      .rejects.toMatchObject({ status: 403 });
  });

  it("allows free samples without a subscription", async () => {
    const result = await StudentLibrary.getDeck(nonSubscriber.id, ids.sample);
    expect(result.tags).toContain("pinned");
  });

  it("rejects unpublished Decks", async () => {
    await expect(StudentLibrary.getDeck(subscriber.id, ids.draft))
      .rejects.toMatchObject({ status: 404 });
  });

  it("does not expose production metadata", async () => {
    const result = await StudentLibrary.getDeck(subscriber.id, ids.deck);
    expect(result).not.toHaveProperty("deckAssignedToId");
    expect(result).not.toHaveProperty("audioAssignedToId");
    expect(result).not.toHaveProperty("narration");
  });

  it("rejects nonexistent content", async () => {
    await expect(StudentLibrary.getDeck(subscriber.id, `${prefix}-missing`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects invalid Students", async () => {
    await expect(StudentLibrary.getDeck(0, ids.deck))
      .rejects.toMatchObject({ status: 400 });
  });
});