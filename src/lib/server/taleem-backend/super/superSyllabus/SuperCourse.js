
import db from "../../../db.js";
import { CourseAccess } from "@prisma/client";
import { fail } from "../../../system/fail.js";

const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];
const ACCESS = Object.values(CourseAccess);

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function fields(src) {
  const data = {};

  if (src.title !== undefined) {
    if (!str(src.title)) fail(400, "Title cannot be empty.");
    data.title = str(src.title);
  }

  if (src.description !== undefined) data.description = src.description;
  if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;

  if (src.access !== undefined) {
    if (!ACCESS.includes(src.access)) fail(400, "Invalid Course access.");
    data.access = src.access;
  }

  if (src.price !== undefined) {
    const price = Number(src.price);
    if (!Number.isInteger(price) || price < 0) fail(400, "Invalid price.");
    data.price = price;
  }

  if (src.sortOrder !== undefined) {
    const sortOrder = Number(src.sortOrder);
    if (!Number.isInteger(sortOrder)) fail(400, "Invalid sort order.");
    data.sortOrder = sortOrder;
  }

  if (src.isActive !== undefined) {
    if (typeof src.isActive !== "boolean") fail(400, "Invalid active state.");
    data.isActive = src.isActive;
  }

  return data;
}

async function mustExist(client, slug) {
  const course = await client.course.findUnique({ where: { slug } });
  if (!course) fail(404, `Course "${slug}" not found.`);
  return course;
}

export const SuperCourse = {

  async getCourses(filters = {}) {
    const where = {};

    if (filters.access !== undefined) {
      if (!ACCESS.includes(filters.access)) fail(400, "Invalid Course access.");
      where.access = filters.access;
    }

    if (filters.isActive !== undefined) {
      if (typeof filters.isActive !== "boolean") fail(400, "Invalid active state.");
      where.isActive = filters.isActive;
    }

    return db.course.findMany({ where, orderBy: ORDER });
  },

  async getCourse(courseId) {
    return mustExist(db, str(courseId));
  },

  async createCourse(input) {
    const slug = str(input.slug);
    if (!slug) fail(400, "Course slug is required.");
    if (!str(input.title)) fail(400, "Course title is required.");

    try {
      return await db.course.create({
        data: { slug, ...fields(input) }
      });
    } catch (err) {
      if (err.code === "P2002") fail(409, `Course "${slug}" already exists.`);
      throw err;
    }
  },

  async updateCourse(courseId, changes) {
    const slug = str(courseId);
    await mustExist(db, slug);

    const data = fields(changes ?? {});
    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.course.update({ where: { slug }, data });
  },

  async deleteCourse(courseId) {
    const slug = str(courseId);

    return db.$transaction(async tx => {
      await mustExist(tx, slug);

      const [groups, decks, subscriptions] = await Promise.all([
        tx.group.count({ where: { courseSlug: slug } }),
        tx.library.count({ where: { courseSlug: slug } }),
        tx.subscription.count({ where: { courseSlug: slug } })
      ]);

      if (groups || decks || subscriptions)
        fail(409, "Course contains Groups, Library items or Subscriptions.");

      await tx.course.delete({ where: { slug } });

      const admins = await tx.admin.findMany({
        select: { id: true, courseSlugs: true }
      });

      for (const admin of admins) {
        const courses = parseList(admin.courseSlugs);

        if (courses.includes(slug)) {
          await tx.admin.update({
            where: { id: admin.id },
            data: { courseSlugs: JSON.stringify(courses.filter(s => s !== slug)) }
          });
        }
      }

      return { ok: true };
    });
  }
};