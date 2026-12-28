import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Syllabus;
const PREFIX = `test-group-${randomUUID()}`;
const slugFilter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");
let sequence = 0;

async function makeCourse() {
  return API.createCourse({
    slug: `${PREFIX}-${++sequence}`,
    title: "Test Course"
  });
}

async function makeGroup(course, slug = `group-${++sequence}`) {
  return API.createGroup({
    courseSlug: course.slug,
    slug,
    title: "Test Group"
  });
}

beforeAll(() => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.library.deleteMany({ where: { courseSlug: slugFilter } }),
    db.group.deleteMany({ where: { courseSlug: slugFilter } }),
    db.course.deleteMany({ where: { slug: slugFilter } })
  ]);
});

describe("Super.Syllabus — Group", () => {

  it("creates a Group inside a Course", async () => {
    const course = await makeCourse();
    const group = await makeGroup(course);

    expect(group.courseSlug).toBe(course.slug);
    expect(group.title).toBe("Test Group");
    expect(group.sortOrder).toBe(0);
  });

  it("appends new Groups in sequence", async () => {
    const course = await makeCourse();
    const first = await makeGroup(course);
    const second = await makeGroup(course);

    expect(first.sortOrder).toBe(0);
    expect(second.sortOrder).toBe(1);
  });

  it("retrieves a Group by ID", async () => {
    const group = await makeGroup(await makeCourse());

    expect(await API.getGroup(group.id)).toEqual(group);
  });

  it("lists only Groups belonging to the requested Course", async () => {
    const courseA = await makeCourse();
    const courseB = await makeCourse();

    const groupA = await makeGroup(courseA);
    await makeGroup(courseB);

    const groups = await API.getGroups(courseA.slug);

    expect(groups).toHaveLength(1);
    expect(groups[0].id).toBe(groupA.id);
  });

  it("updates editable Group fields", async () => {
    const group = await makeGroup(await makeCourse());

    const updated = await API.updateGroup(group.id, {
      title: "Updated Group",
      description: "Updated description",
      thumbnail: "test.webp"
    });

    expect(updated.title).toBe("Updated Group");
    expect(updated.description).toBe("Updated description");
    expect(updated.thumbnail).toBe("test.webp");
  });

  it("preserves Group slug and parent Course", async () => {
    const group = await makeGroup(await makeCourse());

    const updated = await API.updateGroup(group.id, {
      title: "Updated",
      slug: "changed-slug",
      courseSlug: "different-course"
    });

    expect(updated.slug).toBe(group.slug);
    expect(updated.courseSlug).toBe(group.courseSlug);
  });

  it("rejects duplicate slugs within a Course", async () => {
    const course = await makeCourse();
    await makeGroup(course, "chapter-one");

    await expect(makeGroup(course, "chapter-one"))
      .rejects.toMatchObject({ status: 409 });
  });

  it("allows identical Group slugs in different Courses", async () => {
    const first = await makeGroup(await makeCourse(), "chapter-one");
    const second = await makeGroup(await makeCourse(), "chapter-one");

    expect(first.id).not.toBe(second.id);
    expect(first.slug).toBe(second.slug);
  });

  it("rejects creation in a nonexistent Course", async () => {
    await expect(API.createGroup({
      courseSlug: `${PREFIX}-missing`,
      slug: "chapter-one",
      title: "Chapter One"
    })).rejects.toMatchObject({ status: 404 });
  });

  it("rejects creation with an empty title", async () => {
    const course = await makeCourse();

    await expect(API.createGroup({
      courseSlug: course.slug,
      slug: "chapter-one",
      title: ""
    })).rejects.toMatchObject({ status: 400 });
  });

  it("reorders Groups within a Course", async () => {
    const course = await makeCourse();
    const a = await makeGroup(course);
    const b = await makeGroup(course);
    const c = await makeGroup(course);

    const groups = await API.reorderGroups(course.slug, [
      c.slug, a.slug, b.slug
    ]);

    expect(groups.map(g => g.slug)).toEqual([c.slug, a.slug, b.slug]);
    expect(groups.map(g => g.sortOrder)).toEqual([0, 1, 2]);
  });

  it("rejects incomplete reorder lists", async () => {
    const course = await makeCourse();
    const a = await makeGroup(course);
    await makeGroup(course);

    await expect(API.reorderGroups(course.slug, [a.slug]))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects duplicate entries in reorder lists", async () => {
    const course = await makeCourse();
    const a = await makeGroup(course);
    await makeGroup(course);

    await expect(API.reorderGroups(course.slug, [a.slug, a.slug]))
      .rejects.toMatchObject({ status: 400 });
  });

  it("blocks deletion while a Library item exists", async () => {
    const course = await makeCourse();
    const group = await makeGroup(course);

    await db.library.create({
      data: {
        slug: `${PREFIX}-deck`,
        title: "Test Deck",
        type: ContentType.PLAYER,
        courseSlug: course.slug,
        groupSlug: group.slug
      }
    });

    await expect(API.deleteGroup(group.id))
      .rejects.toMatchObject({ status: 409 });

    expect(await API.getGroup(group.id)).toEqual(group);
  });

  it("deletes an empty Group", async () => {
    const group = await makeGroup(await makeCourse());

    expect(await API.deleteGroup(group.id)).toEqual({ ok: true });

    await expect(API.getGroup(group.id))
      .rejects.toMatchObject({ status: 404 });
  });

});