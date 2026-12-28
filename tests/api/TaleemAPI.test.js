import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole } from "@prisma/client";
import db from "../../src/lib/server/db.js";
import { verifyToken } from "../../src/lib/server/system/auth.js";
import { TaleemAPI } from "../../src/lib/server/taleem-backend/TaleemAPI.js";

const prefix = `test-taleem-api-${randomUUID()}`;
const password = "test-password-123";
let student, superAdmin;

beforeAll(async () => {
  student = await TaleemAPI.Public.Auth.register({
    email: `${prefix}-student@test.com`, password, name: "Test Student"
  });

  superAdmin = await db.admin.create({
    data: {
      email: `${prefix}-super@test.com`, password: "test-password",
      role: AdminRole.SUPER_ADMIN, isActive: true
    }
  });
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.admin.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("TaleemAPI structure", () => {
  it("exposes exactly four API interfaces", () => {
    expect(Object.keys(TaleemAPI).sort())
      .toEqual(["Public", "Student", "Super", "Teacher"]);
  });

  it("exposes all Super modules", () => {
    for (const name of [
      "Teacher", "Deck", "Versions", "Syllabus",
      "Media", "Subscriptions", "Inquiries", "Events"
    ]) expect(TaleemAPI.Super[name]).toBeDefined();
  });

  it("exposes all Teacher modules", () => {
    for (const name of ["AssignedDecks", "AssignedAudios", "AssignedRetimings", "Versions", "Media"])
      expect(TaleemAPI.Teacher[name]).toBeDefined();

    expect(TaleemAPI.Teacher.getProfile).toBeTypeOf("function");
    expect(TaleemAPI.Teacher.getDashboard).toBeTypeOf("function");
  });

  it("exposes all core Student modules", () => {
    expect(Object.keys(TaleemAPI.Student).sort()).toEqual([
      "Courses", "Inquiries", "Library", "Subscriptions", "getProfile"
    ]);
  });

  it("exposes all Public modules", () => {
    expect(Object.keys(TaleemAPI.Public).sort()).toEqual([
      "Auth", "Library", "Media", "Syllabus"
    ]);
  });

  it("does not expose deferred modules", () => {
    expect(TaleemAPI.Super.Analytics).toBeUndefined();
    expect(TaleemAPI.Student.Feedback).toBeUndefined();
    expect(TaleemAPI.Student.Notifications).toBeUndefined();
    expect(TaleemAPI.Student.getDashboard).toBeUndefined();
  });
});

describe("TaleemAPI integration", () => {
  it("registers and retrieves a Student through different interfaces", async () => {
    const profile = await TaleemAPI.Student.getProfile(student.id);
    expect(profile.email).toBe(student.email);
    expect(profile).not.toHaveProperty("password");
  });

  it("authenticates the registered Student", async () => {
    const token = await TaleemAPI.Public.Auth.login({
      email: student.email, password
    });

    expect(verifyToken(token)).toMatchObject({ id: student.id, type: "user" });
  });

  it("allows Super to retrieve the registered Student", async () => {
    const result = await TaleemAPI.Super.getStudent(student.id);
    expect(result.id).toBe(student.id);
  });

  it("supports the entire Student-to-Super Inquiry workflow", async () => {
    const inquiry = await TaleemAPI.Student.Inquiries.create(student.id, {
      message: "Please help me."
    });

    const received = await TaleemAPI.Super.Inquiries.get(inquiry.id);
    expect(received.message).toBe("Please help me.");

    await TaleemAPI.Super.Inquiries.reply(inquiry.id, "Certainly.", superAdmin.id);

    const answered = await TaleemAPI.Student.Inquiries.get(student.id, inquiry.id);
    expect(answered.reply).toBe("Certainly.");

    await TaleemAPI.Student.Inquiries.markRead(student.id, inquiry.id);

    const read = await TaleemAPI.Student.Inquiries.get(student.id, inquiry.id);
    expect(read.replyReadAt).toBeInstanceOf(Date);
  });
});