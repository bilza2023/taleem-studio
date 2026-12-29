import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { CourseAccess, ContentType, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { PublicSyllabus } from "../../../src/lib/server/taleem-backend/public/publicSyllabus/PublicSyllabus.js";

const prefix = `test-public-syllabus-${randomUUID()}`;
const open = `${prefix}-open`;
const paid = `${prefix}-paid`;
const hidden = `${prefix}-hidden`;
let group, hiddenGroup;

beforeAll(async () => {
  await db.course.createMany({
    data: [
      { slug: open, title: "Open", access: CourseAccess.OPEN },
      { slug: paid, title: "Paid", access: CourseAccess.SUBSCRIPTION },
      { slug: hidden, title: "Hidden", isActive: false }
    ]
  });

  group = await db.group.create({
    data: { courseSlug: open, slug: "first", title: "First", sortOrder: 1 }
  });
  await db.group.create({
    data: { courseSlug: open, slug: "second", title: "Second", sortOrder: 2 }
  });
  hiddenGroup = await db.group.create({
    data: { courseSlug: hidden, slug: "first", title: "Hidden" }
  });

  const common = { courseSlug: open, groupSlug: "first", type: ContentType.PLAYER };

  await db.library.createMany({
    data: [
      {
        ...common, slug: `${prefix}-published`, title: "Published",
        status: LibraryStatus.PUBLISHED, sortOrder: 1, tags: '["pinned"]',
        body: '{"deck":[]}'
      },
      {
        ...common, slug: `${prefix}-draft`, title: "Draft",
        status: LibraryStatus.DRAFT, sortOrder: 2, body: '{"private":true}'
      },
      {
        ...common, slug: `${prefix}-archived`, title: "Archived",
        status: LibraryStatus.ARCHIVED, sortOrder: 3
      },
      {
        ...common, slug: `${prefix}-article`, title: "Article",
        type: ContentType.ARTICLE, status: LibraryStatus.PUBLISHED, sortOrder: 4
      },
      {
        ...common, slug: `${prefix}-hidden-deck`, title: "Hidden Deck",
        courseSlug: hidden, status: LibraryStatus.PUBLISHED, tags: '["pinned"]'
      }
    ]
  });
});

afterAll(async () => {
  const courses = [open, paid, hidden];
  await db.library.deleteMany({ where: { courseSlug: { in: courses } } });
  await db.group.deleteMany({ where: { courseSlug: { in: courses } } });
  await db.course.deleteMany({ where: { slug: { in: courses } } });
});

describe("PublicSyllabus", () => {
  it("lists only active Courses", async () => {
    const result = await PublicSyllabus.getCourses();
    const slugs = result.map(course => course.slug);
    expect(slugs).toContain(open);
    expect(slugs).toContain(paid);
    expect(slugs).not.toContain(hidden);
  });

  it("filters Courses by access level", async () => {
    const result = await PublicSyllabus.getCourses({ access: CourseAccess.SUBSCRIPTION });
    expect(result.some(course => course.slug === paid)).toBe(true);
    expect(result.every(course => course.access === CourseAccess.SUBSCRIPTION)).toBe(true);
  });

  it("rejects invalid access levels", async () => {
    await expect(PublicSyllabus.getCourses({ access: "INVALID" }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("gets an active Course", async () => {
    expect((await PublicSyllabus.getCourse(open)).slug).toBe(open);
  });

  it("rejects inactive Courses", async () => {
    await expect(PublicSyllabus.getCourse(hidden)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects a missing Course", async () => {
    await expect(PublicSyllabus.getCourse(`${prefix}-missing`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects an omitted Course ID", async () => {
    await expect(PublicSyllabus.getCourse()).rejects.toMatchObject({ status: 400 });
  });

  it("gets Groups in syllabus order", async () => {
    const result = await PublicSyllabus.getGroups(open);
    expect(result.map(item => item.slug)).toEqual(["first", "second"]);
  });

  it("gets a specific Group", async () => {
    expect((await PublicSyllabus.getGroup(group.id)).id).toBe(group.id);
  });

  it("rejects Groups belonging to inactive Courses", async () => {
    await expect(PublicSyllabus.getGroup(hiddenGroup.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects invalid Group IDs", async () => {
    await expect(PublicSyllabus.getGroup(0)).rejects.toMatchObject({ status: 400 });
  });

  it("lists published and draft syllabus entries", async () => {
    const result = await PublicSyllabus.getDecks(group.id);
    expect(result.map(item => item.slug)).toEqual([
      `${prefix}-published`, `${prefix}-draft`, `${prefix}-article`
    ]);
  });

  it("never returns lesson bodies in syllabus cards", async () => {
    const result = await PublicSyllabus.getDecks(group.id);
    expect(result.every(item => !("body" in item))).toBe(true);
  });

  it("lists only published content", async () => {
    const result = await PublicSyllabus.getPublishedDecks({ courseSlug: open });
    expect(result.map(item => item.slug)).toEqual([
      `${prefix}-published`, `${prefix}-article`
    ]);
  });

  it("filters published content by type", async () => {
    const result = await PublicSyllabus.getPublishedDecks({
      courseSlug: open, type: ContentType.ARTICLE
    });
    expect(result).toHaveLength(1);
    expect(result[0].slug).toBe(`${prefix}-article`);
  });

  it("filters published content by tag", async () => {
    const result = await PublicSyllabus.getPublishedDecks({
      courseSlug: open, tag: "pinned"
    });
    expect(result).toHaveLength(1);
    expect(result[0].tags).toContain("pinned");
  });

  it("excludes content from inactive Courses", async () => {
    const result = await PublicSyllabus.getPublishedDecks({ courseSlug: hidden });
    expect(result).toEqual([]);
  });

  it("rejects invalid content types", async () => {
    await expect(PublicSyllabus.getPublishedDecks({ type: "INVALID" }))
      .rejects.toMatchObject({ status: 400 });
  });
});
