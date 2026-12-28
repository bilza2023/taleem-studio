import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { CourseAccess } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Syllabus;
const PREFIX = `test-course-${randomUUID()}`;
let sequence = 0;

const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");
const slugFilter = { startsWith: PREFIX };

async function makeCourse(input = {}) {
  return API.createCourse({
    slug: `${PREFIX}-${++sequence}`,
    title: "Test Course",
    ...input
  });
}

beforeAll(() => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.subscription.deleteMany({ where: { courseSlug: slugFilter } }),
    db.group.deleteMany({ where: { courseSlug: slugFilter } }),
    db.course.deleteMany({ where: { slug: slugFilter } }),
    db.admin.deleteMany({ where: { email: slugFilter } }),
    db.user.deleteMany({ where: { email: slugFilter } })
  ]);
});

describe("Super.Syllabus — Course", () => {

  it("creates a Course with default values", async () => {
    const course = await makeCourse();

    expect(course.title).toBe("Test Course");
    expect(course.access).toBe(CourseAccess.OPEN);
    expect(course.price).toBe(0);
    expect(course.isActive).toBe(true);
  });

  it("creates a paid Course", async () => {
    const course = await makeCourse({
      access: CourseAccess.SUBSCRIPTION,
      price: 2500
    });

    expect(course.access).toBe(CourseAccess.SUBSCRIPTION);
    expect(course.price).toBe(2500);
  });

  it("retrieves a Course by slug", async () => {
    const course = await makeCourse();

    expect(await API.getCourse(course.slug)).toEqual(course);
  });

  it("lists active and inactive Courses", async () => {
    const active = await makeCourse();
    const inactive = await makeCourse({ isActive: false });

    const courses = await API.getCourses();
    const slugs = courses.map(c => c.slug);

    expect(slugs).toContain(active.slug);
    expect(slugs).toContain(inactive.slug);
  });

  it("filters inactive Courses", async () => {
    const course = await makeCourse({ isActive: false });
    const results = await API.getCourses({ isActive: false });

    expect(results.some(c => c.slug === course.slug)).toBe(true);
    expect(results.every(c => c.isActive === false)).toBe(true);
  });

  it("filters by Course access", async () => {
    const course = await makeCourse({ access: CourseAccess.MEMBERS });
    const results = await API.getCourses({ access: CourseAccess.MEMBERS });

    expect(results.some(c => c.slug === course.slug)).toBe(true);
    expect(results.every(c => c.access === CourseAccess.MEMBERS)).toBe(true);
  });

  it("updates Course fields", async () => {
    const course = await makeCourse();

    const updated = await API.updateCourse(course.slug, {
      title: "Updated Course",
      price: 3000,
      isActive: false,
      sortOrder: 10
    });

    expect(updated.title).toBe("Updated Course");
    expect(updated.price).toBe(3000);
    expect(updated.isActive).toBe(false);
    expect(updated.sortOrder).toBe(10);
  });

  it("rejects duplicate Course slugs", async () => {
    const course = await makeCourse();

    await expect(API.createCourse({
      slug: course.slug,
      title: "Duplicate"
    })).rejects.toMatchObject({ status: 409 });
  });

  it("rejects an empty title", async () => {
    await expect(makeCourse({
      title: ""
    })).rejects.toMatchObject({ status: 400 });
  });

  it("rejects invalid Course access", async () => {
    await expect(makeCourse({
      access: "INVALID"
    })).rejects.toMatchObject({ status: 400 });
  });

  it("rejects negative prices", async () => {
    await expect(makeCourse({
      price: -100
    })).rejects.toMatchObject({ status: 400 });
  });

  it("rejects retrieval of a nonexistent Course", async () => {
    await expect(API.getCourse(`${PREFIX}-missing`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("blocks deletion when a Group exists", async () => {
    const course = await makeCourse();

    await db.group.create({
      data: {
        courseSlug: course.slug,
        slug: "test-group",
        title: "Test Group"
      }
    });

    await expect(API.deleteCourse(course.slug))
      .rejects.toMatchObject({ status: 409 });

    expect(await API.getCourse(course.slug)).toEqual(course);
  });

  it("blocks deletion when Subscription history exists", async () => {
    const course = await makeCourse();

    const user = await db.user.create({
      data: {
        email: `${PREFIX}@example.com`,
        password: "test-password"
      }
    });

    await db.subscription.create({
      data: {
        userId: user.id,
        courseSlug: course.slug,
        cancelledAt: new Date()
      }
    });

    await expect(API.deleteCourse(course.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("deletes an unused Course and cleans Teacher Course references", async () => {
    const course = await makeCourse();

    const teacher = await db.admin.create({
      data: {
        email: `${PREFIX}-teacher@example.com`,
        password: "test-password",
        courseSlugs: JSON.stringify([course.slug])
      }
    });

    expect(await API.deleteCourse(course.slug)).toEqual({ ok: true });

    await expect(API.getCourse(course.slug))
      .rejects.toMatchObject({ status: 404 });

    const updated = await db.admin.findUnique({
      where: { id: teacher.id }
    });

    expect(JSON.parse(updated.courseSlugs)).toEqual([]);
  });

});