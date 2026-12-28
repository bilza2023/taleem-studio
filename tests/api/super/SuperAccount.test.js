import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { SuperAccount } from "../../../src/lib/server/taleem-backend/super/superAccount/SuperAccount.js";

const prefix = `test-super-account-${randomUUID()}`;
let superAdmin, inactive, teacher;

beforeAll(async () => {
  superAdmin = await db.admin.create({
    data: {
      email: `${prefix}-active@test.com`, password: "test-password",
      role: AdminRole.SUPER_ADMIN, isActive: true
    }
  });

  inactive = await db.admin.create({
    data: {
      email: `${prefix}-inactive@test.com`, password: "test-password",
      role: AdminRole.SUPER_ADMIN, isActive: false
    }
  });

  teacher = await db.admin.create({
    data: {
      email: `${prefix}-teacher@test.com`, password: "test-password",
      role: AdminRole.ADMIN, isActive: true
    }
  });
});

afterAll(async () => {
  await db.admin.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("SuperAccount.getProfile", () => {
  it("returns the correct Super profile", async () => {
    const result = await SuperAccount.getProfile(superAdmin.id);
    expect(result.id).toBe(superAdmin.id);
    expect(result.email).toBe(superAdmin.email);
    expect(result.role).toBe(AdminRole.SUPER_ADMIN);
  });

  it("identifies Super correctly", async () => {
    const result = await SuperAccount.getProfile(superAdmin.id);
    expect(result.isSuper).toBe(true);
    expect(result.isActive).toBe(true);
  });

  it("never exposes the password", async () => {
    const result = await SuperAccount.getProfile(superAdmin.id);
    expect(result).not.toHaveProperty("password");
  });

  it("returns Course slugs as an array", async () => {
    const result = await SuperAccount.getProfile(superAdmin.id);
    expect(Array.isArray(result.courseSlugs)).toBe(true);
  });

  it("rejects inactive Super accounts", async () => {
    await expect(SuperAccount.getProfile(inactive.id))
      .rejects.toMatchObject({ status: 403 });
  });

  it("rejects Teacher accounts", async () => {
    await expect(SuperAccount.getProfile(teacher.id))
      .rejects.toMatchObject({ status: 403 });
  });

  it("rejects nonexistent Super accounts", async () => {
    await expect(SuperAccount.getProfile(2147483647))
      .rejects.toMatchObject({ status: 403 });
  });

  it.each([0, -1, null, undefined, "123", 1.5])(
    "rejects invalid Super ID %s", async id => {
      await expect(SuperAccount.getProfile(id))
        .rejects.toMatchObject({ status: 400 });
    }
  );
});