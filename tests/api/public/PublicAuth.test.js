import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { hashPassword, checkPassword, verifyToken } from "../../../src/lib/server/system/auth.js";
import { PublicAuth } from "../../../src/lib/server/taleem-backend/public/publicAuth/PublicAuth.js";

const prefix = `test-auth-${randomUUID()}`;
const password = "test-password-123";
let student, teacher, superAdmin, inactive;

beforeAll(async () => {
  const hash = await hashPassword(password);

  student = await db.user.create({
    data: { email: `${prefix}-student@test.com`, password: hash }
  });

  teacher = await db.admin.create({
    data: {
      email: `${prefix}-teacher@test.com`, password: hash,
      role: AdminRole.ADMIN, isActive: true
    }
  });

  superAdmin = await db.admin.create({
    data: {
      email: `${prefix}-super@test.com`, password: hash,
      role: AdminRole.SUPER_ADMIN, isActive: true
    }
  });

  inactive = await db.admin.create({
    data: {
      email: `${prefix}-inactive@test.com`, password: hash,
      role: AdminRole.ADMIN, isActive: false
    }
  });
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.admin.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("PublicAuth.register", () => {
  it("registers a Student with a hashed password", async () => {
    const email = `${prefix}-new@test.com`;
    const result = await PublicAuth.register({ email, password, name: "New Student" });

    expect(result.email).toBe(email);
    expect(result.name).toBe("New Student");
    expect(result).not.toHaveProperty("password");

    const row = await db.user.findUnique({ where: { id: result.id } });
    expect(row.password).not.toBe(password);
    expect(await checkPassword(password, row.password)).toBe(true);
  });

  it("rejects duplicate emails", async () => {
    await expect(PublicAuth.register({ email: student.email, password }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("rejects invalid emails", async () => {
    await expect(PublicAuth.register({ email: "invalid", password }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects short passwords", async () => {
    await expect(PublicAuth.register({ email: `${prefix}-short@test.com`, password: "123" }))
      .rejects.toMatchObject({ status: 400 });
  });
});

describe("PublicAuth.login", () => {
  it("returns a valid Student token", async () => {
    const token = await PublicAuth.login({ email: student.email, password });
    expect(verifyToken(token)).toMatchObject({ id: student.id, type: "user" });
  });

  it("rejects incorrect passwords", async () => {
    await expect(PublicAuth.login({ email: student.email, password: "wrong" }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects unknown Students", async () => {
    await expect(PublicAuth.login({ email: `${prefix}-missing@test.com`, password }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects missing credentials", async () => {
    await expect(PublicAuth.login({})).rejects.toMatchObject({ status: 400 });
  });
});

describe("PublicAuth.adminLogin", () => {
  it("authenticates a Teacher", async () => {
    const token = await PublicAuth.adminLogin({ email: teacher.email, password });
    expect(verifyToken(token)).toMatchObject({ email: teacher.email, type: "admin" });
  });

  it("authenticates Super", async () => {
    const token = await PublicAuth.adminLogin({ email: superAdmin.email, password });
    expect(verifyToken(token)).toMatchObject({ email: superAdmin.email, type: "admin" });
  });

  it("rejects inactive Teachers", async () => {
    await expect(PublicAuth.adminLogin({ email: inactive.email, password }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects incorrect passwords", async () => {
    await expect(PublicAuth.adminLogin({ email: teacher.email, password: "wrong" }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects Student credentials", async () => {
    await expect(PublicAuth.adminLogin({ email: student.email, password }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects missing credentials", async () => {
    await expect(PublicAuth.adminLogin({})).rejects.toMatchObject({ status: 400 });
  });
});