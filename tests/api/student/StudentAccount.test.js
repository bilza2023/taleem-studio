import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import db from "../../../src/lib/server/db.js";
import { StudentAccount } from "../../../src/lib/server/taleem-backend/student/studentAccount/StudentAccount.js";

const prefix = `test-student-${randomUUID()}`;
let student, otherStudent;

beforeAll(async () => {
  student = await db.user.create({
    data: {
      email: `${prefix}-one@test.com`,
      name: "Test Student", password: "test-password"
    }
  });

  otherStudent = await db.user.create({
    data: { email: `${prefix}-two@test.com`, password: "test-password" }
  });
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("StudentAccount.getProfile", () => {
  it("returns the correct Student profile", async () => {
    const result = await StudentAccount.getProfile(student.id);
    expect(result.id).toBe(student.id);
    expect(result.email).toBe(student.email);
    expect(result.name).toBe("Test Student");
  });

  it("does not return the password", async () => {
    const result = await StudentAccount.getProfile(student.id);
    expect(result).not.toHaveProperty("password");
  });

  it("returns the creation date", async () => {
    const result = await StudentAccount.getProfile(student.id);
    expect(result.createdAt).toBeInstanceOf(Date);
  });

  it("supports Students without a name", async () => {
    const result = await StudentAccount.getProfile(otherStudent.id);
    expect(result.name).toBeNull();
  });

  it("returns only the requested Student", async () => {
    const result = await StudentAccount.getProfile(otherStudent.id);
    expect(result.id).toBe(otherStudent.id);
    expect(result.email).not.toBe(student.email);
  });

  it("rejects a nonexistent Student", async () => {
    await expect(StudentAccount.getProfile(2147483647))
      .rejects.toMatchObject({ status: 404 });
  });

  it.each([0, -1, null, undefined, "123", 1.5])(
    "rejects invalid Student ID %s", async id => {
      await expect(StudentAccount.getProfile(id))
        .rejects.toMatchObject({ status: 400 });
    }
  );
});