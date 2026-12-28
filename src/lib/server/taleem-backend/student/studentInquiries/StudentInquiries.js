import db from "../../../db.js";
import { InquiryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { StudentAccount } from "../studentAccount/StudentAccount.js";

const WEEKLY_LIMIT = 2;
const MESSAGE_MAX = 1000;
const select = {
  id: true, courseSlug: true, message: true, reply: true,
  repliedAt: true, replyReadAt: true, status: true,
  createdAt: true, updatedAt: true
};

function validateId(id) {
  if (!Number.isInteger(id) || id < 1)
    fail(400, "Invalid Inquiry ID.");
}

export const StudentInquiries = {
  async create(studentId, data) {
    await StudentAccount.getProfile(studentId);

    const message = typeof data?.message === "string" ? data.message.trim() : "";
    if (!message) fail(400, "Write a message first.");
    if (message.length > MESSAGE_MAX) fail(400, "Message is too long.");

    return db.$transaction(async tx => {
      const weekAgo = new Date(Date.now() - 7 * 86400000);
      const count = await tx.inquiry.count({
        where: { userId: studentId, createdAt: { gte: weekAgo } }
      });

      if (count >= WEEKLY_LIMIT) fail(429, "Weekly Inquiry limit reached.");

      const course = data.courseSlug
        ? await tx.course.findUnique({ where: { slug: data.courseSlug } })
        : null;

      return tx.inquiry.create({
        data: {
          userId: studentId, message, courseSlug: course?.slug ?? null,
          status: InquiryStatus.OPEN, isPublic: false
        },
        select
      });
    });
  },

  async list(studentId, filters = {}) {
    await StudentAccount.getProfile(studentId);
    const limit = Number(filters.limit ?? 20);
    if (!Number.isInteger(limit) || limit < 1) fail(400, "Invalid limit.");

    return db.inquiry.findMany({
      where: { userId: studentId },
      select,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: Math.min(limit, 100)
    });
  },

  async get(studentId, inquiryId) {
    await StudentAccount.getProfile(studentId);
    validateId(inquiryId);

    const inquiry = await db.inquiry.findFirst({
      where: { id: inquiryId, userId: studentId },
      select
    });
    if (!inquiry) fail(404, "Inquiry not found.");
    return inquiry;
  },

  async markRead(studentId, inquiryId = null) {
    await StudentAccount.getProfile(studentId);
    if (inquiryId !== null) validateId(inquiryId);

    await db.inquiry.updateMany({
      where: {
        userId: studentId,
        ...(inquiryId !== null ? { id: inquiryId } : {}),
        repliedAt: { not: null },
        replyReadAt: null
      },
      data: { replyReadAt: new Date() }
    });

    return { ok: true };
  }
};