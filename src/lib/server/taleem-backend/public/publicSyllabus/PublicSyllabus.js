import db from "../../../db.js";
import { CourseAccess, ContentType, LibraryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { shape } from "../../../system/utils.js";

const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];
const select = {
  slug: true, title: true, description: true, thumbnail: true,
  type: true, status: true, courseSlug: true, groupSlug: true,
  sortOrder: true, allowCommunication: true, tags: true,
  createdAt: true, updatedAt: true
};

async function getCourse(courseId) {
  if (typeof courseId !== "string" || !courseId.trim())
    fail(400, "Invalid Course ID.");

  const course = await db.course.findFirst({
    where: { slug: courseId, isActive: true }
  });
  if (!course) fail(404, "Course not found.");
  return course;
}

async function getGroup(groupId) {
  if (!Number.isInteger(groupId) || groupId < 1)
    fail(400, "Invalid Group ID.");

  const group = await db.group.findFirst({
    where: { id: groupId, course: { is: { isActive: true } } }
  });
  if (!group) fail(404, "Group not found.");
  return group;
}

export const PublicSyllabus = {
  async getCourses(filters = {}) {
    const where = { isActive: true };

    if (filters.access !== undefined) {
      if (!Object.values(CourseAccess).includes(filters.access))
        fail(400, "Invalid Course access.");
      where.access = filters.access;
    }

    return db.course.findMany({ where, orderBy: ORDER });
  },

  getCourse,
  getGroup,

  async getGroups(courseId) {
    await getCourse(courseId);
    return db.group.findMany({
      where: { courseSlug: courseId },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }]
    });
  },

  async getDecks(groupId) {
    const group = await getGroup(groupId);

    const items = await db.library.findMany({
      where: {
        courseSlug: group.courseSlug, groupSlug: group.slug,
        status: { in: [LibraryStatus.PUBLISHED, LibraryStatus.DRAFT] }
      },
      select, orderBy: ORDER
    });

    return items.map(shape);
  },

  async getPublishedDecks(filters = {}) {
    const where = {
      status: LibraryStatus.PUBLISHED,
      group: { is: { course: { is: { isActive: true } } } }
    };

    if (filters.courseSlug) where.courseSlug = filters.courseSlug;
    if (filters.groupSlug) where.groupSlug = filters.groupSlug;
    if (filters.tag) where.tags = { contains: JSON.stringify(filters.tag) };

    if (filters.type !== undefined) {
      if (!Object.values(ContentType).includes(filters.type))
        fail(400, "Invalid content type.");
      where.type = filters.type;
    }

    const items = await db.library.findMany({
      where, select, orderBy: ORDER
    });

    return items.map(shape);
  }
};