
import db from "../../../db.js";
import { AdminRole } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { hashPassword } from "../../../system/auth.js";

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function shape(teacher) {
  const { password, ...safe } = teacher;
  return { ...safe, courseSlugs: parseList(safe.courseSlugs) };
}

function slugList(value) {
  if (!Array.isArray(value) || !value.every(s => typeof s === "string" && s.trim()))
    fail(400, "Invalid Course slug list.");

  return JSON.stringify([...new Set(value.map(s => s.trim()))]);
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 6)
    fail(400, "Password must be at least 6 characters.");
}

async function mustExist(client, teacherId) {
  if (!Number.isInteger(teacherId) || teacherId < 1)
    fail(400, "Invalid Teacher ID.");

  const teacher = await client.admin.findFirst({
    where: { id: teacherId, role: AdminRole.ADMIN }
  });

  if (!teacher) fail(404, "Teacher not found.");
  return teacher;
}

export const SuperTeacherManagement = {

  async getTeachers(filters = {}) {
    const where = { role: AdminRole.ADMIN };

    if (filters.isActive !== undefined) {
      if (typeof filters.isActive !== "boolean")
        fail(400, "Invalid active state.");
      where.isActive = filters.isActive;
    }

    const teachers = await db.admin.findMany({
      where,
      orderBy: { email: "asc" }
    });

    return teachers.map(shape);
  },

  async getTeacher(teacherId) {
    return shape(await mustExist(db, teacherId));
  },

  async makeTeacher(input) {
    const email = typeof input.email === "string" ? input.email.trim() : "";

    if (!email || !email.includes("@"))
      fail(400, "A valid email is required.");

    validatePassword(input.password);

    if (input.role !== undefined && input.role !== AdminRole.ADMIN)
      fail(403, "Only Teacher accounts can be created.");

    try {
      return shape(await db.admin.create({
        data: {
          email,
          password: await hashPassword(input.password),
          role: AdminRole.ADMIN,
          courseSlugs: slugList(input.courseSlugs ?? [])
        }
      }));
    } catch (err) {
      if (err.code === "P2002") fail(409, "Teacher email already exists.");
      throw err;
    }
  },

  async updateTeacher(teacherId, changes = {}) {
    const data = {};

    if (changes.password !== undefined) {
      validatePassword(changes.password);
      data.password = await hashPassword(changes.password);
    }

    if (changes.courseSlugs !== undefined)
      data.courseSlugs = slugList(changes.courseSlugs);

    if (changes.role !== undefined && changes.role !== AdminRole.ADMIN)
      fail(403, "Teacher role cannot be changed.");

    if (changes.isActive !== undefined) {
      if (typeof changes.isActive !== "boolean")
        fail(400, "Invalid active state.");

      data.isActive = changes.isActive;
    }

    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.$transaction(async tx => {
      await mustExist(tx, teacherId);

      if (data.isActive === false) {
        const [decks, audios, retimings] = await Promise.all([
          tx.library.count({ where: { deckAssignedToId: teacherId } }),
          tx.library.count({ where: { audioAssignedToId: teacherId } }),
          tx.audio.count({ where: { retimingAssignedToId: teacherId } })
        ]);

        if (decks || audios || retimings)
          fail(409, "Unassign all Decks, Audios and Retimings before deactivation.");
      }

      return shape(await tx.admin.update({
        where: { id: teacherId },
        data
      }));
    });
  }
};