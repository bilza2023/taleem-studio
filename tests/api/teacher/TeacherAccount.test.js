import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { TeacherAccount } from "../../../src/lib/server/taleem-backend/teacher/teacherAccount/TeacherAccount.js";

const prefix = `test-teacher-account-${randomUUID()}`;
let teacher, inactive, superAdmin;

beforeAll(async () => {
  teacher = await db.admin.create({
    data: {
      email: `${prefix}-active@test.com`, password: "test-password",
      role: AdminRole.ADMIN, isActive: true,
      courseSlugs: JSON.stringify(["math"])
    }
  });

  inactive = await db.admin.create({
    data: {
      email: `${prefix}-inactive@test.com`, password: "test-password",
      role: AdminRole.ADMIN, isActive: false
    }
  });

  superAdmin = await db.admin.create({
    data: {
      email: `${prefix}-super@test.com`, password: "test-password",
      role: AdminRole.SUPER_ADMIN, isActive: true
    }
  });
});

afterAll(async () => {
  await db.admin.deleteMany({
    where: { email: { startsWith: prefix } }
  });
});

describe("TeacherAccount.getProfile", () => {
  it("returns the correct Teacher", async () => {
    const result = await TeacherAccount.getProfile(teacher.id);
    expect(result.id).toBe(teacher.id);
    expect(result.email).toBe(teacher.email);
  });

  it("never returns the password", async () => {
    const result = await TeacherAccount.getProfile(teacher.id);
    expect(result).not.toHaveProperty("password");
  });

  it("parses assigned Courses", async () => {
    const result = await TeacherAccount.getProfile(teacher.id);
    expect(result.courseSlugs).toEqual(["math"]);
  });

  it("rejects inactive Teachers", async () => {
    await expect(TeacherAccount.getProfile(inactive.id))
      .rejects.toMatchObject({ status: 403 });
  });

  it("rejects Super accounts", async () => {
    await expect(TeacherAccount.getProfile(superAdmin.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects nonexistent Teachers", async () => {
    await expect(TeacherAccount.getProfile(2147483647))
      .rejects.toMatchObject({ status: 404 });
  });

  it.each([0, -1, null, "123", 1.5])("rejects invalid ID %s", async id => {
    await expect(TeacherAccount.getProfile(id))
      .rejects.toMatchObject({ status: 400 });
  });
});

describe("TeacherAccount.getDashboard", () => {
  it("returns the correct Teacher dashboard", async () => {
    const result = await TeacherAccount.getDashboard(teacher.id);
    expect(result.teacher.id).toBe(teacher.id);
    expect(result.teacher).not.toHaveProperty("password");
  });

  it("returns empty assignments for a new Teacher", async () => {
    const result = await TeacherAccount.getDashboard(teacher.id);
    expect(result.AssignedDecks).toEqual([]);
    expect(result.AssignedAudios).toEqual([]);
    expect(result.AssignedRetimings).toEqual([]);
    expect(result.Versions).toEqual([]);
    expect(result.RecentlyCompleted).toEqual([]);
  });

  it("returns correct dashboard counts", async () => {
    const result = await TeacherAccount.getDashboard(teacher.id);
    expect(result.counts).toEqual({
      AssignedDecks: 0, SubmittedDecks: 0, AssignedAudios: 0,
      AssignedRetimings: 0, Versions: 0, UnreviewedVersions: 0
    });
  });

  it("rejects inactive Teachers", async () => {
    await expect(TeacherAccount.getDashboard(inactive.id))
      .rejects.toMatchObject({ status: 403 });
  });
});