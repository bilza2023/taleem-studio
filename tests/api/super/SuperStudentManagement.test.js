import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const PREFIX = `test-student-${randomUUID()}`;
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

let sequence = 0;

async function makeStudent(input = {}) {
  return db.user.create({
    data: {
      email: `${PREFIX}-${++sequence}@example.com`,
      name: `${PREFIX} Student`,
      password: "test-password",
      ...input
    }
  });
}

beforeAll(() => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.user.deleteMany({
    where: { email: { startsWith: PREFIX } }
  });
});

describe("Super — Student management", () => {

  it("lists existing Students", async () => {
    const student = await makeStudent();
    const students = await Super.getStudents();

    expect(students.some(s => s.id === student.id)).toBe(true);
  });

  it("retrieves a Student by ID", async () => {
    const student = await makeStudent();
    const result = await Super.getStudent(student.id);

    expect(result.id).toBe(student.id);
    expect(result.email).toBe(student.email);
    expect(result.name).toBe(student.name);
  });

  it("does not expose passwords when retrieving a Student", async () => {
    const student = await makeStudent();

    expect((await Super.getStudent(student.id)).password).toBeUndefined();
  });

  it("does not expose passwords in Student listings", async () => {
    const students = await Super.getStudents();

    expect(students.every(s => s.password === undefined)).toBe(true);
  });

  it("searches Students by email", async () => {
    const student = await makeStudent();

    const results = await Super.getStudents({
      search: student.email
    });

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(student.id);
  });

  it("searches Students by name", async () => {
    const name = `${PREFIX}-unique-name`;
    const student = await makeStudent({ name });

    const results = await Super.getStudents({ search: name });

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(student.id);
  });

  it("returns an empty list when search has no matches", async () => {
    expect(await Super.getStudents({
      search: `${PREFIX}-nonexistent`
    })).toEqual([]);
  });

  it("rejects an invalid Student ID", async () => {
    await expect(Super.getStudent(0))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects a nonexistent Student ID", async () => {
    const student = await makeStudent();

    await db.user.delete({ where: { id: student.id } });

    await expect(Super.getStudent(student.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("does not expose manual Student creation", () => {
    expect(Super.makeStudent).toBeUndefined();
  });

  it("does not expose permanent Student deletion", () => {
    expect(Super.deleteStudent).toBeUndefined();
  });

});