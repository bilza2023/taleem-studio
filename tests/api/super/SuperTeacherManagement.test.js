import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole, ContentType } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";
import { checkPassword } from "../../../src/lib/server/system/auth.js";

const PREFIX = `test-teacher-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

let sequence = 0;
let course, group;

async function makeTeacher(input = {}) {
  return Super.makeTeacher({
    email: `${PREFIX}-${++sequence}@example.com`,
    password: "test-password",
    ...input
  });
}

async function makeDeck(data = {}) {
  return db.library.create({
    data: {
      slug: `${PREFIX}-deck-${++sequence}`,
      title: "Test Deck",
      type: ContentType.PLAYER,
      courseSlug: course.slug,
      groupSlug: group.slug,
      ...data
    }
  });
}

beforeAll(async () => {
  if (!testDatabase) throw new Error("Tests must use test.db.");

  course = await Super.Syllabus.createCourse({
    slug: PREFIX,
    title: "Test Course"
  });

  group = await Super.Syllabus.createGroup({
    courseSlug: course.slug,
    slug: "test-group",
    title: "Test Group"
  });
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.events.deleteMany({ where: { metadata: { contains: PREFIX } } }),
    db.audio.deleteMany({ where: { slug: filter } }),
    db.library.deleteMany({ where: { slug: filter } }),
    db.group.deleteMany({ where: { courseSlug: filter } }),
    db.course.deleteMany({ where: { slug: filter } }),
    db.admin.deleteMany({ where: { email: filter } })
  ]);
});

describe("Super — Teacher management", () => {

  it("creates an active Teacher", async () => {
    const teacher = await makeTeacher();

    expect(teacher.role).toBe(AdminRole.ADMIN);
    expect(teacher.isActive).toBe(true);
    expect(teacher.courseSlugs).toEqual([]);
    expect(teacher.password).toBeUndefined();
  });

  it("stores a hashed password", async () => {
    const teacher = await makeTeacher();
    const row = await db.admin.findUnique({ where: { id: teacher.id } });

    expect(row.password).not.toBe("test-password");
    expect(await checkPassword("test-password", row.password)).toBe(true);
  });

  it("retrieves a Teacher by ID", async () => {
    const teacher = await makeTeacher();

    expect(await Super.getTeacher(teacher.id)).toEqual(teacher);
  });

  it("lists Teachers without exposing passwords", async () => {
    const teacher = await makeTeacher();
    const teachers = await Super.getTeachers();

    expect(teachers.some(t => t.id === teacher.id)).toBe(true);
    expect(teachers.every(t => t.password === undefined)).toBe(true);
  });

  it("excludes Super accounts from Teacher management", async () => {
    const admin = await db.admin.create({
      data: {
        email: `${PREFIX}-super@example.com`,
        password: "test-password",
        role: AdminRole.SUPER_ADMIN
      }
    });

    const teachers = await Super.getTeachers();
    expect(teachers.some(t => t.id === admin.id)).toBe(false);

    await expect(Super.getTeacher(admin.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects duplicate Teacher emails", async () => {
    const teacher = await makeTeacher();

    await expect(makeTeacher({ email: teacher.email }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("rejects an invalid email", async () => {
    await expect(makeTeacher({ email: "invalid" }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects a short password", async () => {
    await expect(makeTeacher({ password: "123" }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("cannot create a Super through Teacher management", async () => {
    await expect(makeTeacher({ role: AdminRole.SUPER_ADMIN }))
      .rejects.toMatchObject({ status: 403 });
  });

  it("cannot promote a Teacher to Super", async () => {
    const teacher = await makeTeacher();

    await expect(Super.updateTeacher(teacher.id, {
      role: AdminRole.SUPER_ADMIN
    })).rejects.toMatchObject({ status: 403 });
  });

  it("updates a Teacher password", async () => {
    const teacher = await makeTeacher();

    await Super.updateTeacher(teacher.id, {
      password: "changed-password"
    });

    const row = await db.admin.findUnique({ where: { id: teacher.id } });

    expect(await checkPassword("changed-password", row.password)).toBe(true);
  });

  it("updates and deduplicates Course slugs", async () => {
    const teacher = await makeTeacher();

    const updated = await Super.updateTeacher(teacher.id, {
      courseSlugs: [course.slug, course.slug]
    });

    expect(updated.courseSlugs).toEqual([course.slug]);
  });

  it("deactivates a Teacher without assignments", async () => {
    const teacher = await makeTeacher();

    const updated = await Super.updateTeacher(teacher.id, {
      isActive: false
    });

    expect(updated.isActive).toBe(false);
    expect((await Super.getTeacher(teacher.id)).id).toBe(teacher.id);
  });

  it("reactivates a Teacher", async () => {
    const teacher = await makeTeacher();

    await Super.updateTeacher(teacher.id, { isActive: false });

    expect((await Super.updateTeacher(teacher.id, {
      isActive: true
    })).isActive).toBe(true);
  });

  it("lists inactive Teachers", async () => {
    const teacher = await makeTeacher();

    await Super.updateTeacher(teacher.id, { isActive: false });

    const teachers = await Super.getTeachers({ isActive: false });

    expect(teachers.some(t => t.id === teacher.id)).toBe(true);
    expect(teachers.every(t => !t.isActive)).toBe(true);
  });

  it("blocks deactivation with an assigned Deck", async () => {
    const teacher = await makeTeacher();

    await makeDeck({ deckAssignedToId: teacher.id });

    await expect(Super.updateTeacher(teacher.id, { isActive: false }))
      .rejects.toMatchObject({ status: 409 });

    expect((await Super.getTeacher(teacher.id)).isActive).toBe(true);
  });

  it("blocks deactivation with an Audio assignment", async () => {
    const teacher = await makeTeacher();

    await makeDeck({
      frozenAt: new Date(),
      audioAssignedToId: teacher.id
    });

    await expect(Super.updateTeacher(teacher.id, { isActive: false }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("blocks deactivation with a Retiming assignment", async () => {
    const teacher = await makeTeacher();
    const deck = await makeDeck({ frozenAt: new Date() });

    await db.audio.create({
      data: {
        slug: `${PREFIX}-audio-${++sequence}`,
        title: "Test Version",
        librarySlug: deck.slug,
        retimingAssignedToId: teacher.id
      }
    });

    await expect(Super.updateTeacher(teacher.id, { isActive: false }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("permits deactivation after explicit unassignment", async () => {
    const teacher = await makeTeacher();
    const deck = await makeDeck({ deckAssignedToId: teacher.id });

    await Super.Teacher.unassignDeck(teacher.id, deck.slug);

    const updated = await Super.updateTeacher(teacher.id, {
      isActive: false
    });

    expect(updated.isActive).toBe(false);
  });

  it("preserves historical Version attribution after deactivation", async () => {
    const teacher = await makeTeacher();
    const deck = await makeDeck({ frozenAt: new Date() });

    const version = await db.audio.create({
      data: {
        slug: `${PREFIX}-audio-${++sequence}`,
        title: "Completed Version",
        librarySlug: deck.slug,
        uploadedById: teacher.id
      }
    });

    await Super.updateTeacher(teacher.id, { isActive: false });

    const saved = await db.audio.findUnique({
      where: { slug: version.slug }
    });

    expect(saved.uploadedById).toBe(teacher.id);
  });

  it("does not expose permanent Teacher deletion", () => {
    expect(Super.deleteTeacher).toBeUndefined();
  });

});