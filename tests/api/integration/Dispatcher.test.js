import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole, ContentType, CourseAccess, LibraryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { makeUserToken, makeAdminToken } from "../../../src/lib/server/system/auth.js";
import { request } from "../../../src/lib/server/dispatcher.js";

const prefix = `test-dispatcher-${randomUUID()}`;
const ownDeck = `${prefix}-own`;
const otherDeck = `${prefix}-other`;
const publishedDeck = `${prefix}-published`;

let student, otherStudent, teacher, otherTeacher, superAdmin, inactive;
let userToken, otherUserToken, teacherToken, superToken, inactiveToken;
let ownInquiry, otherInquiry;

const call = (module, method, data = {}, tokens = {}) =>
  request({ module, method, data, ...tokens });

beforeAll(async () => {
  const createUser = name => db.user.create({
    data: { email: `${prefix}-${name}@test.com`, password: "test-password" }
  });

  const createAdmin = (name, role = AdminRole.ADMIN, isActive = true) =>
    db.admin.create({
      data: {
        email: `${prefix}-${name}@test.com`,
        password: "test-password", role, isActive
      }
    });

  student = await createUser("student");
  otherStudent = await createUser("other-student");
  teacher = await createAdmin("teacher");
  otherTeacher = await createAdmin("other-teacher");
  superAdmin = await createAdmin("super", AdminRole.SUPER_ADMIN);
  inactive = await createAdmin("inactive", AdminRole.ADMIN, false);

  userToken = makeUserToken(student);
  otherUserToken = makeUserToken(otherStudent);
  teacherToken = makeAdminToken(teacher);
  superToken = makeAdminToken(superAdmin);
  inactiveToken = makeAdminToken(inactive);

  await db.course.create({
    data: { slug: prefix, title: "Test Course", access: CourseAccess.SUBSCRIPTION }
  });

  await db.group.create({
    data: { courseSlug: prefix, slug: "chapter", title: "Chapter" }
  });

  const common = {
    courseSlug: prefix, groupSlug: "chapter", title: "Deck",
    type: ContentType.PLAYER, body: '{"deck":[]}'
  };

  await db.library.createMany({
    data: [
      { ...common, slug: ownDeck, deckAssignedToId: teacher.id },
      { ...common, slug: otherDeck, deckAssignedToId: otherTeacher.id },
      { ...common, slug: publishedDeck, status: LibraryStatus.PUBLISHED }
    ]
  });

  await db.subscription.create({
    data: {
      userId: student.id, courseSlug: prefix,
      startsAt: new Date(Date.now() - 86400000),
      endsAt: new Date(Date.now() + 86400000)
    }
  });

  ownInquiry = await db.inquiry.create({
    data: { userId: student.id, message: "Own Inquiry" }
  });

  otherInquiry = await db.inquiry.create({
    data: { userId: otherStudent.id, message: "Other Inquiry" }
  });
});

afterAll(async () => {
  await db.events.deleteMany({ where: { metadata: { contains: prefix } } });
  await db.subscription.deleteMany({ where: { courseSlug: prefix } });
  await db.library.deleteMany({ where: { courseSlug: prefix } });
  await db.group.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.admin.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("Dispatcher authentication", () => {
  it("allows public requests without authentication", async () => {
    const result = await call("public.syllabus", "getCourse", { courseId: prefix });
    expect(result.slug).toBe(prefix);
  });

  it("authenticates a Student", async () => {
    const result = await call("student.account", "getProfile", {}, { userToken });
    expect(result.id).toBe(student.id);
  });

  it("authenticates a Teacher", async () => {
    const result = await call("teacher.account", "getProfile", {}, {
      adminToken: teacherToken
    });
    expect(result.id).toBe(teacher.id);
  });

  it("authenticates Super", async () => {
    const result = await call("super.account", "getProfile", {}, {
      adminToken: superToken
    });
    expect(result.id).toBe(superAdmin.id);
  });

  it.each(["student", "teacher", "super"])(
    "rejects anonymous %s requests", async role => {
      await expect(call(`${role}.account`, "getProfile"))
        .rejects.toMatchObject({ status: 401 });
    }
  );

  it("rejects invalid Student tokens", async () => {
    await expect(call("student.account", "getProfile", {}, { userToken: "invalid" }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects invalid Admin tokens", async () => {
    await expect(call("super.account", "getProfile", {}, { adminToken: "invalid" }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects inactive Teacher accounts", async () => {
    await expect(call("teacher.account", "getProfile", {}, { adminToken: inactiveToken }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects tokens of the wrong identity type", async () => {
    await expect(call("student.account", "getProfile", {}, { userToken: teacherToken }))
      .rejects.toMatchObject({ status: 401 });
  });
});

describe("Dispatcher authorization", () => {
  it("blocks Teacher access to Super operations", async () => {
    await expect(call("super.syllabus", "deleteCourse", { courseId: prefix }, {
      adminToken: teacherToken
    })).rejects.toMatchObject({ status: 403 });
  });

  it("blocks Super impersonating a Teacher", async () => {
    await expect(call("teacher.account", "getProfile", {}, { adminToken: superToken }))
      .rejects.toMatchObject({ status: 403 });
  });

  it("ignores a spoofed Student ID", async () => {
    const result = await call("student.account", "getProfile", {
      studentId: otherStudent.id
    }, { userToken });

    expect(result.id).toBe(student.id);
  });

  it("ignores a spoofed Teacher ID", async () => {
    const result = await call("teacher.account", "getProfile", {
      teacherId: otherTeacher.id
    }, { adminToken: teacherToken });

    expect(result.id).toBe(teacher.id);
  });

  it("ignores a spoofed Super ID", async () => {
    const result = await call("super.account", "getProfile", {
      superId: teacher.id
    }, { adminToken: superToken });

    expect(result.id).toBe(superAdmin.id);
  });

  it("permits Super to select a target Student", async () => {
    const result = await call("super.student", "getStudent", {
      studentId: otherStudent.id
    }, { adminToken: superToken });

    expect(result.id).toBe(otherStudent.id);
  });

  it("does not combine identities when both tokens exist", async () => {
    const result = await call("student.account", "getProfile", {}, {
      userToken, adminToken: superToken
    });

    expect(result.id).toBe(student.id);
  });

  it("blocks access to another Student's Inquiry", async () => {
    await expect(call("student.inquiries", "get", {
      studentId: otherStudent.id, inquiryId: otherInquiry.id
    }, { userToken })).rejects.toMatchObject({ status: 404 });
  });

  it("creates Inquiries for the authenticated Student only", async () => {
    const result = await call("student.inquiries", "create", {
      studentId: otherStudent.id, message: "Dispatcher Inquiry"
    }, { userToken });

    const row = await db.inquiry.findUnique({ where: { id: result.id } });
    expect(row.userId).toBe(student.id);
  });

  it("records the authenticated Super as reply author", async () => {
    await call("super.inquiries", "reply", {
      inquiryId: ownInquiry.id, text: "Reply", superId: teacher.id
    }, { adminToken: superToken });

    const row = await db.inquiry.findUnique({ where: { id: ownInquiry.id } });
    expect(row.repliedBy).toBe(superAdmin.email);
  });

  it("lists only the authenticated Teacher's assigned Decks", async () => {
    const result = await call("teacher.assignedDecks", "list", {
      teacherId: otherTeacher.id
    }, { adminToken: teacherToken });

    expect(result.map(item => item.slug)).toEqual([ownDeck]);
  });

  it("blocks reading another Teacher's assigned Deck", async () => {
    const result = await call("teacher.assignedDecks", "get", {
      teacherId: otherTeacher.id, deckId: otherDeck
    }, { adminToken: teacherToken });

    expect(result).toBeNull();
  });

  it("blocks editing another Teacher's assigned Deck", async () => {
    await expect(call("teacher.assignedDecks", "saveDeck", {
      teacherId: otherTeacher.id, deckId: otherDeck, body: { deck: [1] }
    }, { adminToken: teacherToken })).rejects.toThrow("Deck cannot be edited");
  });

  it("allows editing the Teacher's own assigned Deck", async () => {
    const body = { deck: [], test: true };
    await call("teacher.assignedDecks", "saveDeck", {
      deckId: ownDeck, body
    }, { adminToken: teacherToken });

    const row = await db.library.findUnique({ where: { slug: ownDeck } });
    expect(JSON.parse(row.body)).toEqual(body);
  });
});

describe("Dispatcher content access", () => {
  it("rejects anonymous access to paid content", async () => {
    await expect(call("public.library", "play", { libraryId: publishedDeck }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects unsubscribed Students", async () => {
    await expect(call("public.library", "play", { libraryId: publishedDeck }, {
      userToken: otherUserToken
    })).rejects.toMatchObject({ status: 403 });
  });

  it("allows subscribed Students", async () => {
    const result = await call("public.library", "play", {
      libraryId: publishedDeck
    }, { userToken });

    expect(result.slug).toBe(publishedDeck);
  });

  it("supports the existing Player alias", async () => {
    const result = await call("actions.player", "play", {
      slug: publishedDeck
    }, { userToken });

    expect(result.slug).toBe(publishedDeck);
  });

  it("blocks unpublished content from the Public API", async () => {
    await expect(call("public.library", "getLesson", { libraryId: ownDeck }))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe("Dispatcher request validation", () => {
  it.each([
    ["unknown.account", "getProfile"],
    ["super.unknown", "list"],
    ["public.library", "unknown"],
    ["__proto__.account", "read"],
    ["public.constructor", "read"],
    ["public.library", "constructor"],
    ["public.library", "__proto__"]
  ])("rejects unregistered route %s.%s", async (module, method) => {
    await expect(call(module, method)).rejects.toMatchObject({ status: 404 });
  });

  it.each(["public", "public.library.extra", null, ""])(
    "rejects invalid module %s", async module => {
      await expect(call(module, "getLesson")).rejects.toMatchObject({ status: 400 });
    }
  );

  it.each([[], "invalid", 123, true])("rejects invalid data %j", async data => {
    await expect(call("public.syllabus", "getCourses", data))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects missing method", async () => {
    await expect(request({ module: "public.syllabus" }))
      .rejects.toMatchObject({ status: 400 });
  });
});