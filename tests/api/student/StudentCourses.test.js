import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { CourseAccess, ContentType, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { StudentCourses } from "../../../src/lib/server/taleem-backend/student/studentCourses/StudentCourses.js";

const prefix = `test-student-courses-${randomUUID()}`;
const active = `${prefix}-active`;
const inactive = `${prefix}-inactive`;
let student, group, hiddenGroup;

beforeAll(async () => {
  student = await db.user.create({
    data: { email: `${prefix}@test.com`, password: "test-password" }
  });

  await db.course.createMany({
    data: [
      { slug: active, title: "Active Course", access: CourseAccess.SUBSCRIPTION },
      { slug: inactive, title: "Inactive Course", isActive: false }
    ]
  });

  group = await db.group.create({
    data: { courseSlug: active, slug: "chapter-1", title: "Chapter 1" }
  });

  hiddenGroup = await db.group.create({
    data: { courseSlug: inactive, slug: "chapter-1", title: "Hidden Chapter" }
  });

  await db.library.createMany({
    data: [
      {
        slug: `${prefix}-published`, title: "Published",
        type: ContentType.PLAYER, status: LibraryStatus.PUBLISHED,
        courseSlug: active, groupSlug: group.slug, sortOrder: 1,
        body: '{"deck":[]}'
      },
      {
        slug: `${prefix}-draft`, title: "Coming Soon",
        type: ContentType.PLAYER, status: LibraryStatus.DRAFT,
        courseSlug: active, groupSlug: group.slug, sortOrder: 2,
        body: '{"private":true}', narration: "Private narration"
      },
      {
        slug: `${prefix}-archived`, title: "Archived",
        type: ContentType.PLAYER, status: LibraryStatus.ARCHIVED,
        courseSlug: active, groupSlug: group.slug, sortOrder: 3
      }
    ]
  });
});

afterAll(async () => {
  await db.library.deleteMany({ where: { courseSlug: { in: [active, inactive] } } });
  await db.group.deleteMany({ where: { courseSlug: { in: [active, inactive] } } });
  await db.course.deleteMany({ where: { slug: { in: [active, inactive] } } });
  await db.user.deleteMany({ where: { email: `${prefix}@test.com` } });
});

describe("StudentCourses", () => {
  it("lists active Courses", async () => {
    const result = await StudentCourses.list(student.id);
    expect(result.some(course => course.slug === active)).toBe(true);
  });

  it("excludes inactive Courses", async () => {
    const result = await StudentCourses.list(student.id);
    expect(result.some(course => course.slug === inactive)).toBe(false);
  });

  it("gets a Course without requiring a subscription", async () => {
    const result = await StudentCourses.get(student.id, active);
    expect(result.slug).toBe(active);
  });

  it("rejects inactive Courses", async () => {
    await expect(StudentCourses.get(student.id, inactive))
      .rejects.toMatchObject({ status: 404 });
  });

  it("gets Course Groups", async () => {
    const result = await StudentCourses.getGroups(student.id, active);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(group.id);
  });

  it("rejects Groups from inactive Courses", async () => {
    await expect(StudentCourses.getGroups(student.id, inactive))
      .rejects.toMatchObject({ status: 404 });
  });

  it("returns published and draft Decks in syllabus order", async () => {
    const result = await StudentCourses.getDecks(student.id, group.id);
    expect(result.map(item => item.status))
      .toEqual([LibraryStatus.PUBLISHED, LibraryStatus.DRAFT]);
  });

  it("excludes archived Decks", async () => {
    const result = await StudentCourses.getDecks(student.id, group.id);
    expect(result.some(item => item.status === LibraryStatus.ARCHIVED)).toBe(false);
  });

  it("never exposes lesson bodies or narration in syllabus listings", async () => {
    const result = await StudentCourses.getDecks(student.id, group.id);
    for (const item of result) {
      expect(item).not.toHaveProperty("body");
      expect(item).not.toHaveProperty("narration");
    }
  });

  it("rejects Deck listings from inactive Courses", async () => {
    await expect(StudentCourses.getDecks(student.id, hiddenGroup.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects invalid Students", async () => {
    await expect(StudentCourses.list(0))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects nonexistent Groups", async () => {
    await expect(StudentCourses.getDecks(student.id, 2147483647))
      .rejects.toMatchObject({ status: 404 });
  });
});
