import db from "../../../db.js";
import { AdminRole } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { parseList } from "../../../system/utils.js";

export const SuperAccount = {
  async getProfile(superId) {
    if (!Number.isInteger(superId) || superId < 1)
      fail(400, "Invalid Super ID.");

    const admin = await db.admin.findFirst({
      where: { id: superId, role: AdminRole.SUPER_ADMIN, isActive: true },
      select: {
        id: true, email: true, role: true, isActive: true,
        courseSlugs: true, createdAt: true, updatedAt: true
      }
    });

    if (!admin) fail(403, "Super unavailable.");

    return { ...admin, courseSlugs: parseList(admin.courseSlugs), isSuper: true };
  }
};