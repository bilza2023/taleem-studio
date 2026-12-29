import { describe, it, expect } from "vitest";
import { AdminRole } from "@prisma/client";
import { defineAbilitiesFor } from "../../../src/lib/server/abilities.js";
import { Roles as R, Actions as A, Subjects as S } from "../../../src/lib/server/permissions.js";

const anonymous = { user: null, admin: null };
const student = { user: { id: 1 }, admin: null };
const teacher = {
  user: null,
  admin: { id: 2, role: AdminRole.ADMIN, isActive: true }
};
const superAdmin = {
  user: null,
  admin: { id: 3, role: AdminRole.SUPER_ADMIN, isActive: true },
  isSuper: true
};

function allowed(ctx, role, action, subject) {
  return defineAbilitiesFor(ctx, role).can(action, subject);
}

describe("Public permissions", () => {
  it.each([
    [A.LOGIN, S.AUTH],
    [A.REGISTER, S.AUTH],
    [A.READ, S.CONTENT],
    [A.READ, S.COURSE],
    [A.READ, S.GROUP],
    [A.READ, S.IMAGE],
    [A.READ, S.SVG],
    [A.READ, S.AUDIO]
  ])("allows %s %s", (action, subject) => {
    expect(allowed(anonymous, R.PUBLIC, action, subject)).toBe(true);
  });

  it.each([
    [A.READ, S.ACCOUNT],
    [A.CREATE, S.COURSE],
    [A.UPDATE, S.DECK],
    [A.READ, S.INQUIRY],
    [A.GRANT, S.SUBSCRIPTION],
    [A.PUBLISH, S.VERSION]
  ])("denies %s %s", (action, subject) => {
    expect(allowed(anonymous, R.PUBLIC, action, subject)).toBe(false);
  });
});

describe("Student permissions", () => {
  it.each([
    [A.READ, S.ACCOUNT],
    [A.READ, S.COURSE],
    [A.READ, S.LIBRARY],
    [A.READ, S.SUBSCRIPTION],
    [A.READ, S.INQUIRY],
    [A.CREATE, S.INQUIRY],
    [A.UPDATE, S.INQUIRY]
  ])("allows %s %s", (action, subject) => {
    expect(allowed(student, R.STUDENT, action, subject)).toBe(true);
  });

  it.each([
    [A.CREATE, S.DECK],
    [A.UPDATE, S.COURSE],
    [A.REPLY, S.INQUIRY],
    [A.GRANT, S.SUBSCRIPTION],
    [A.READ, S.TEACHER],
    [A.PUBLISH, S.VERSION]
  ])("denies %s %s", (action, subject) => {
    expect(allowed(student, R.STUDENT, action, subject)).toBe(false);
  });
});

describe("Teacher permissions", () => {
  it.each([
    [A.READ, S.DASHBOARD],
    [A.READ, S.ACCOUNT],
    [A.READ, S.ASSIGNED_DECKS],
    [A.UPDATE, S.ASSIGNED_DECKS],
    [A.COMPLETE, S.ASSIGNED_DECKS],
    [A.READ, S.ASSIGNED_AUDIOS],
    [A.UPLOAD, S.VERSION],
    [A.PREVIEW, S.VERSION],
    [A.UPDATE, S.ASSIGNED_RETIMINGS],
    [A.READ, S.MEDIA]
  ])("allows %s %s", (action, subject) => {
    expect(allowed(teacher, R.TEACHER, action, subject)).toBe(true);
  });

  it.each([
    [A.CREATE, S.COURSE],
    [A.CREATE, S.DECK],
    [A.ARCHIVE, S.LIBRARY],
    [A.FREEZE, S.DECK],
    [A.ASSIGN, S.ASSIGNED_DECKS],
    [A.PUBLISH, S.VERSION],
    [A.DELETE, S.VERSION],
    [A.UPDATE, S.IMAGE],
    [A.CREATE, S.SVG],
    [A.GRANT, S.SUBSCRIPTION],
    [A.REPLY, S.INQUIRY],
    [A.READ, S.STUDENT]
  ])("denies %s %s", (action, subject) => {
    expect(allowed(teacher, R.TEACHER, action, subject)).toBe(false);
  });
});

describe("Super permissions", () => {
  it.each([
    [A.CREATE, S.TEACHER],
    [A.UPDATE, S.TEACHER],
    [A.READ, S.STUDENT],
    [A.CREATE, S.COURSE],
    [A.DELETE, S.GROUP],
    [A.FREEZE, S.DECK],
    [A.ASSIGN, S.ASSIGNED_DECKS],
    [A.REASSIGN, S.ASSIGNED_DECKS],
    [A.PUBLISH, S.VERSION],
    [A.DELETE, S.VERSION],
    [A.GRANT, S.SUBSCRIPTION],
    [A.REVOKE, S.SUBSCRIPTION],
    [A.REPLY, S.INQUIRY],
    [A.UPLOAD, S.IMAGE],
    [A.READ, S.EVENT]
  ])("allows %s %s", (action, subject) => {
    expect(allowed(superAdmin, R.SUPER, action, subject)).toBe(true);
  });

  it("does not allow Event deletion", () => {
    expect(allowed(superAdmin, R.SUPER, A.DELETE, S.EVENT)).toBe(false);
  });
});

describe("Role isolation", () => {
  it("blocks anonymous Student access", () => {
    expect(allowed(anonymous, R.STUDENT, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("blocks anonymous Teacher access", () => {
    expect(allowed(anonymous, R.TEACHER, A.READ, S.DASHBOARD)).toBe(false);
  });

  it("blocks anonymous Super access", () => {
    expect(allowed(anonymous, R.SUPER, A.READ, S.DASHBOARD)).toBe(false);
  });

  it("prevents Student impersonating Teacher", () => {
    expect(allowed(student, R.TEACHER, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("prevents Teacher impersonating Student", () => {
    expect(allowed(teacher, R.STUDENT, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("prevents Teacher impersonating Super", () => {
    expect(allowed(teacher, R.SUPER, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("prevents Super impersonating Teacher", () => {
    expect(allowed(superAdmin, R.TEACHER, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("rejects inactive Teachers", () => {
    const ctx = { ...teacher, admin: { ...teacher.admin, isActive: false } };
    expect(allowed(ctx, R.TEACHER, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("rejects inactive Super accounts", () => {
    const ctx = { ...superAdmin, admin: { ...superAdmin.admin, isActive: false } };
    expect(allowed(ctx, R.SUPER, A.READ, S.ACCOUNT)).toBe(false);
  });

  it("does not combine privileges when both tokens exist", () => {
    const ctx = { ...superAdmin, user: student.user };
    expect(allowed(ctx, R.STUDENT, A.READ, S.ACCOUNT)).toBe(true);
    expect(allowed(ctx, R.STUDENT, A.PUBLISH, S.VERSION)).toBe(false);
  });

  it("does not inherit Super privileges in Public routes", () => {
    expect(allowed(superAdmin, R.PUBLIC, A.DELETE, S.COURSE)).toBe(false);
  });

  it("denies unknown roles", () => {
    expect(allowed(superAdmin, "unknown", A.READ, S.ACCOUNT)).toBe(false);
  });
});