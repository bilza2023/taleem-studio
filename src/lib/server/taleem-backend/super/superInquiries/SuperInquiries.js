import db from "../../../db.js";
import { AdminRole, InquiryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";

const USER_SELECT = { id: true, email: true, name: true };
const STATUSES = Object.values(InquiryStatus);

function shape(row) {
  let tags = [];
  try {
    const parsed = JSON.parse(row.tags ?? "[]");
    if (Array.isArray(parsed)) tags = parsed;
  } catch {}

  return { ...row, tags };
}

async function mustExist(client, inquiryId) {
  if (!Number.isInteger(inquiryId) || inquiryId < 1)
    fail(400, "Invalid Inquiry ID.");

  const inquiry = await client.inquiry.findUnique({
    where: { id: inquiryId },
    include: { user: { select: USER_SELECT } }
  });

  if (!inquiry) fail(404, "Inquiry not found.");
  return inquiry;
}

export const SuperInquiries = {

  async list(filters = {}) {
    const where = {};

    if (filters.status !== undefined) {
      if (!STATUSES.includes(filters.status))
        fail(400, "Invalid Inquiry status.");

      where.status = filters.status;
    }

    if (filters.courseSlug) where.courseSlug = filters.courseSlug;
    if (filters.userId) where.userId = filters.userId;

    if (filters.tag)
      where.tags = { contains: JSON.stringify(filters.tag) };

    const page = Math.max(1, Math.floor(Number(filters.page) || 1));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(filters.pageSize) || 20)));

    const [items, total] = await Promise.all([
      db.inquiry.findMany({
        where,
        include: { user: { select: USER_SELECT } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      db.inquiry.count({ where })
    ]);

    return {
      items: items.map(shape),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize))
    };
  },

  async get(inquiryId) {
    return shape(await mustExist(db, inquiryId));
  },

  async reply(inquiryId, text, superId) {
    const reply = typeof text === "string" ? text.trim() : "";
    if (!reply) fail(400, "Write a reply first.");

    if (!Number.isInteger(superId) || superId < 1)
      fail(400, "Invalid Super ID.");

    return db.$transaction(async tx => {
      const superAdmin = await tx.admin.findFirst({
        where: {
          id: superId,
          role: AdminRole.SUPER_ADMIN,
          isActive: true
        }
      });

      if (!superAdmin) fail(403, "Super unavailable.");

      await mustExist(tx, inquiryId);

      return shape(await tx.inquiry.update({
        where: { id: inquiryId },
        data: {
          reply,
          repliedBy: superAdmin.email,
          repliedAt: new Date(),
          replyReadAt: null,
          status: InquiryStatus.ANSWERED
        }
      }));
    });
  },

  async setStatus(inquiryId, status) {
    if (!STATUSES.includes(status))
      fail(400, "Invalid Inquiry status.");

    await mustExist(db, inquiryId);

    return shape(await db.inquiry.update({
      where: { id: inquiryId },
      data: { status }
    }));
  },

  async setTags(inquiryId, tags) {
    if (!Array.isArray(tags) || !tags.every(t => typeof t === "string"))
      fail(400, "Invalid tags.");

    await mustExist(db, inquiryId);

    return shape(await db.inquiry.update({
      where: { id: inquiryId },
      data: {
        tags: JSON.stringify([...new Set(tags.map(t => t.trim()).filter(Boolean))])
      }
    }));
  }
};