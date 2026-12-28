import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { InquiryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { StudentInquiries } from "../../../src/lib/server/taleem-backend/student/studentInquiries/StudentInquiries.js";

const prefix = `test-inquiries-${randomUUID()}`;
let student, otherStudent;

beforeAll(async () => {
  student = await db.user.create({
    data: { email: `${prefix}-one@test.com`, password: "test-password" }
  });
  otherStudent = await db.user.create({
    data: { email: `${prefix}-two@test.com`, password: "test-password" }
  });
  await db.course.create({ data: { slug: prefix, title: "Test Course" } });
});

beforeEach(async () => {
  await db.inquiry.deleteMany({
    where: { userId: { in: [student.id, otherStudent.id] } }
  });
});

afterAll(async () => {
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.course.deleteMany({ where: { slug: prefix } });
});

describe("StudentInquiries", () => {
  it("creates a private Inquiry", async () => {
    const result = await StudentInquiries.create(student.id, { message: "Hello Super" });
    expect(result.message).toBe("Hello Super");
    expect(result.status).toBe(InquiryStatus.OPEN);

    const row = await db.inquiry.findUnique({ where: { id: result.id } });
    expect(row.userId).toBe(student.id);
    expect(row.isPublic).toBe(false);
  });

  it("trims the message", async () => {
    const result = await StudentInquiries.create(student.id, { message: "  Hello  " });
    expect(result.message).toBe("Hello");
  });

  it("accepts a valid Course reference", async () => {
    const result = await StudentInquiries.create(student.id, {
      message: "Course question", courseSlug: prefix
    });
    expect(result.courseSlug).toBe(prefix);
  });

  it("supports Inquiries without a Course", async () => {
    const result = await StudentInquiries.create(student.id, { message: "General question" });
    expect(result.courseSlug).toBeNull();
  });

  it("rejects empty messages", async () => {
    await expect(StudentInquiries.create(student.id, { message: "   " }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects oversized messages", async () => {
    await expect(StudentInquiries.create(student.id, { message: "x".repeat(1001) }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("enforces two Inquiries per week", async () => {
    await StudentInquiries.create(student.id, { message: "First" });
    await StudentInquiries.create(student.id, { message: "Second" });

    await expect(StudentInquiries.create(student.id, { message: "Third" }))
      .rejects.toMatchObject({ status: 429 });
  });

  it("does not count Inquiries older than seven days", async () => {
    await db.inquiry.createMany({
      data: ["Old one", "Old two"].map(message => ({
        userId: student.id, message,
        createdAt: new Date(Date.now() - 8 * 86400000)
      }))
    });

    const result = await StudentInquiries.create(student.id, { message: "New" });
    expect(result.message).toBe("New");
  });

  it("lists only the Student's own Inquiries", async () => {
    await StudentInquiries.create(student.id, { message: "Mine" });
    await StudentInquiries.create(otherStudent.id, { message: "Not mine" });

    const result = await StudentInquiries.list(student.id);
    expect(result).toHaveLength(1);
    expect(result[0].message).toBe("Mine");
  });

  it("gets a specific Inquiry", async () => {
    const inquiry = await StudentInquiries.create(student.id, { message: "Question" });
    const result = await StudentInquiries.get(student.id, inquiry.id);
    expect(result.id).toBe(inquiry.id);
  });

  it("blocks access to another Student's Inquiry", async () => {
    const inquiry = await StudentInquiries.create(otherStudent.id, { message: "Private" });

    await expect(StudentInquiries.get(student.id, inquiry.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("does not expose internal tags or responder identity", async () => {
    const inquiry = await StudentInquiries.create(student.id, { message: "Question" });
    const result = await StudentInquiries.get(student.id, inquiry.id);
    expect(result).not.toHaveProperty("tags");
    expect(result).not.toHaveProperty("repliedBy");
  });

  it("returns Super's reply", async () => {
    const inquiry = await db.inquiry.create({
      data: {
        userId: student.id, message: "Question", reply: "Answer",
        repliedAt: new Date(), status: InquiryStatus.ANSWERED
      }
    });

    const result = await StudentInquiries.get(student.id, inquiry.id);
    expect(result.reply).toBe("Answer");
  });

  it("marks a reply as read", async () => {
    const inquiry = await db.inquiry.create({
      data: {
        userId: student.id, message: "Question", reply: "Answer",
        repliedAt: new Date(), status: InquiryStatus.ANSWERED
      }
    });

    await StudentInquiries.markRead(student.id, inquiry.id);

    const result = await StudentInquiries.get(student.id, inquiry.id);
    expect(result.replyReadAt).toBeInstanceOf(Date);
  });

  it("cannot mark another Student's reply as read", async () => {
    const inquiry = await db.inquiry.create({
      data: {
        userId: otherStudent.id, message: "Private", reply: "Answer",
        repliedAt: new Date(), status: InquiryStatus.ANSWERED
      }
    });

    await StudentInquiries.markRead(student.id, inquiry.id);

    const result = await StudentInquiries.get(otherStudent.id, inquiry.id);
    expect(result.replyReadAt).toBeNull();
  });

  it("rejects invalid Students", async () => {
    await expect(StudentInquiries.list(0))
      .rejects.toMatchObject({ status: 400 });
  });
});