import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { CourseAccess, ContentType, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { PublicLibrary } from "../../../src/lib/server/taleem-backend/public/publicLibrary/PublicLibrary.js";

const prefix = `test-public-library-${randomUUID()}`;
const courses = {
  open: `${prefix}-open`, members: `${prefix}-members`,
  paid: `${prefix}-paid`, hidden: `${prefix}-hidden`
};
let student, expiredStudent;

beforeAll(async () => {
  student = await db.user.create({
    data: { email: `${prefix}-student@test.com`, password: "test-password" }
  });

  expiredStudent = await db.user.create({
    data: { email: `${prefix}-expired@test.com`, password: "test-password" }
  });

  await db.course.createMany({
    data: [
      { slug: courses.open, title: "Open", access: CourseAccess.OPEN },
      { slug: courses.members, title: "Members", access: CourseAccess.MEMBERS },
      { slug: courses.paid, title: "Paid", access: CourseAccess.SUBSCRIPTION },
      { slug: courses.hidden, title: "Hidden", isActive: false }
    ]
  });

  for (const courseSlug of Object.values(courses)) {
    await db.group.create({
      data: { courseSlug, slug: "chapter", title: "Chapter" }
    });
  }

  const common = {
    title: "Lesson", type: ContentType.PLAYER,
    status: LibraryStatus.PUBLISHED, groupSlug: "chapter",
    body: '{"deck":[]}'
  };

  await db.library.createMany({
    data: [
      ...Object.values(courses).map(courseSlug => ({
        ...common, slug: courseSlug, courseSlug
      })),
      {
        ...common, slug: `${prefix}-sample`,
        courseSlug: courses.paid, tags: '["pinned"]'
      },
      {
        ...common, slug: `${prefix}-draft`,
        courseSlug: courses.open, status: LibraryStatus.DRAFT
      },
      {
        ...common, slug: `${prefix}-archived`,
        courseSlug: courses.open, status: LibraryStatus.ARCHIVED
      }
    ]
  });

  await db.subscription.createMany({
    data: [
      {
        userId: student.id, courseSlug: courses.paid,
        startsAt: new Date(Date.now() - 86400000),
        endsAt: new Date(Date.now() + 86400000)
      },
      {
        userId: expiredStudent.id, courseSlug: courses.paid,
        startsAt: new Date(Date.now() - 3 * 86400000),
        endsAt: new Date(Date.now() - 86400000)
      }
    ]
  });
});

afterAll(async () => {
  const slugs = Object.values(courses);
  await db.subscription.deleteMany({ where: { courseSlug: { in: slugs } } });
  await db.library.deleteMany({ where: { courseSlug: { in: slugs } } });
  await db.group.deleteMany({ where: { courseSlug: { in: slugs } } });
  await db.course.deleteMany({ where: { slug: { in: slugs } } });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("PublicLibrary", () => {
  it("allows anonymous access to OPEN content", async () => {
    const result = await PublicLibrary.getLesson(courses.open);
    expect(result.slug).toBe(courses.open);
    expect(result.body).toBe('{"deck":[]}');
  });

  it("requires login for MEMBERS content", async () => {
    await expect(PublicLibrary.getLesson(courses.members))
      .rejects.toMatchObject({ status: 401 });
  });

  it("allows logged-in Students to access MEMBERS content", async () => {
    const result = await PublicLibrary.getLesson(courses.members, student.id);
    expect(result.courseSlug).toBe(courses.members);
  });

  it("requires login for paid content", async () => {
    await expect(PublicLibrary.getLesson(courses.paid))
      .rejects.toMatchObject({ status: 401 });
  });

  it("allows active subscribers to access paid content", async () => {
    const result = await PublicLibrary.getLesson(courses.paid, student.id);
    expect(result.slug).toBe(courses.paid);
  });

  it("blocks expired subscriptions", async () => {
    await expect(PublicLibrary.getLesson(courses.paid, expiredStudent.id))
      .rejects.toMatchObject({ status: 403 });
  });

  it("allows anonymous access to pinned samples", async () => {
    const result = await PublicLibrary.getLesson(`${prefix}-sample`);
    expect(result.tags).toContain("pinned");
  });

  it("blocks draft content", async () => {
    await expect(PublicLibrary.getLesson(`${prefix}-draft`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("blocks archived content", async () => {
    await expect(PublicLibrary.getLesson(`${prefix}-archived`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("blocks content belonging to inactive Courses", async () => {
    await expect(PublicLibrary.getLesson(courses.hidden))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects nonexistent content", async () => {
    await expect(PublicLibrary.getLesson(`${prefix}-missing`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects a nonexistent Student identity", async () => {
    await expect(PublicLibrary.getLesson(courses.members, 2147483647))
      .rejects.toMatchObject({ status: 404 });
  });

  it.each(["", null, undefined, 123])("rejects invalid Library ID %s", async id => {
    await expect(PublicLibrary.getLesson(id))
      .rejects.toMatchObject({ status: 400 });
  });

  it("uses the same access rules for the Player", async () => {
    const result = await PublicLibrary.play(courses.open);
    expect(result.slug).toBe(courses.open);

    await expect(PublicLibrary.play(courses.paid))
      .rejects.toMatchObject({ status: 401 });
  });

  it("returns only published pinned blog cards", async () => {
    const result = await PublicLibrary.getPinned();

    for (const item of result) {
      expect(item.courseSlug).toBe("blog");
      expect(item.status).toBe(LibraryStatus.PUBLISHED);
      expect(item.tags).toContain("pinned");
      expect(item).not.toHaveProperty("body");
    }
  });
});