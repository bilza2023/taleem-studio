
import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const ORDER = [{ sortOrder: "asc" }, { id: "asc" }];

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

function fields(src) {
  const data = {};

  if (src.title !== undefined) {
    if (!str(src.title)) fail(400, "Title cannot be empty.");
    data.title = str(src.title);
  }

  if (src.description !== undefined) data.description = src.description;
  if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;

  return data;
}

async function mustExist(client, groupId) {
  if (!Number.isInteger(groupId) || groupId < 1)
    fail(400, "Invalid Group ID.");

  const group = await client.group.findUnique({ where: { id: groupId } });
  if (!group) fail(404, "Group not found.");
  return group;
}

export const SuperGroup = {

  async getGroups(courseId) {
    const courseSlug = str(courseId);
    if (!courseSlug) fail(400, "Course slug is required.");

    return db.group.findMany({
      where: { courseSlug },
      orderBy: ORDER
    });
  },

  async getGroup(groupId) {
    return mustExist(db, groupId);
  },

  async createGroup(input) {
    const courseSlug = str(input.courseSlug);
    const slug = str(input.slug);

    if (!courseSlug) fail(400, "Course slug is required.");
    if (!slug) fail(400, "Group slug is required.");
    if (!str(input.title)) fail(400, "Group title is required.");

    try {
      return await db.$transaction(async tx => {
        const course = await tx.course.findUnique({
          where: { slug: courseSlug }
        });

        if (!course) fail(404, "Course not found.");

        const last = await tx.group.findFirst({
          where: { courseSlug },
          orderBy: { sortOrder: "desc" },
          select: { sortOrder: true }
        });

        return tx.group.create({
          data: {
            courseSlug,
            slug,
            ...fields(input),
            sortOrder: (last?.sortOrder ?? -1) + 1
          }
        });
      });
    } catch (err) {
      if (err.code === "P2002") fail(409, "Group already exists in this Course.");
      throw err;
    }
  },

  async updateGroup(groupId, changes) {
    await mustExist(db, groupId);

    const data = fields(changes ?? {});
    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.group.update({
      where: { id: groupId },
      data
    });
  },

  async deleteGroup(groupId) {
    return db.$transaction(async tx => {
      const group = await mustExist(tx, groupId);

      const count = await tx.library.count({
        where: {
          courseSlug: group.courseSlug,
          groupSlug: group.slug
        }
      });

      if (count) fail(409, "Group contains Library items.");

      await tx.group.delete({ where: { id: groupId } });

      return { ok: true };
    });
  },

  async reorderGroups(courseId, slugs) {
    const courseSlug = str(courseId);
    if (!courseSlug) fail(400, "Course slug is required.");

    return db.$transaction(async tx => {
      const course = await tx.course.findUnique({
        where: { slug: courseSlug }
      });

      if (!course) fail(404, "Course not found.");

      const groups = await tx.group.findMany({
        where: { courseSlug },
        select: { id: true, slug: true }
      });

      const known = new Map(groups.map(g => [g.slug, g.id]));

      const valid =
        Array.isArray(slugs) &&
        slugs.length === known.size &&
        new Set(slugs).size === slugs.length &&
        slugs.every(slug => known.has(slug));

      if (!valid)
        fail(400, "Supply every Group slug exactly once.");

      for (const [sortOrder, slug] of slugs.entries()) {
        await tx.group.update({
          where: { id: known.get(slug) },
          data: { sortOrder }
        });
      }

      return tx.group.findMany({
        where: { courseSlug },
        orderBy: ORDER
      });
    });
  }
};