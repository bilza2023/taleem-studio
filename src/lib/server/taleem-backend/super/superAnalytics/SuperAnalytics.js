import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const blank = () => ({
  total: 0,
  student: 0,
  admin: 0,
  anonymous: 0
});

function actor(row) {
  if (row.role === "admin") return "admin";

  if (row.userId != null && ["student", "user"].includes(row.role))
    return "student";

  return "anonymous";
}

function add(opens, role, count) {
  opens[role] += count;
  opens.total += count;
}

export const SuperAnalytics = {

  async summary(filters = {}) {
    const days = Number(filters.days ?? 0);

    if (!Number.isInteger(days) || days < 0)
      fail(400, "Invalid number of days.");

    const where = { name: "lesson.open" };

    if (days) {
      where.createdAt = {
        gte: new Date(Date.now() - days * 86400000)
      };
    }

    const [rows, courses, items] = await Promise.all([
      db.analyticsEvent.groupBy({
        by: ["courseSlug", "slug", "role", "userId"],
        where,
        _count: { _all: true }
      }),
      db.course.findMany({
        orderBy: [{ sortOrder: "asc" }, { slug: "asc" }]
      }),
      db.library.findMany({
        select: { slug: true, title: true }
      })
    ]);

    const totals = { opens: blank(), students: new Set() };
    const stats = new Map();

    for (const row of rows) {
      const count = row._count._all;
      const role = actor(row);

      if (!stats.has(row.courseSlug)) {
        stats.set(row.courseSlug, {
          opens: blank(),
          students: new Set(),
          lessons: new Map()
        });
      }

      const course = stats.get(row.courseSlug);

      if (!course.lessons.has(row.slug)) {
        course.lessons.set(row.slug, {
          slug: row.slug,
          opens: blank(),
          students: new Set()
        });
      }

      const lesson = course.lessons.get(row.slug);

      add(totals.opens, role, count);
      add(course.opens, role, count);
      add(lesson.opens, role, count);

      if (role === "student") {
        totals.students.add(row.userId);
        course.students.add(row.userId);
        lesson.students.add(row.userId);
      }
    }

    const titles = new Map(items.map(item => [item.slug, item.title]));

    return {
      totals: {
        opens: totals.opens,
        uniqueStudents: totals.students.size
      },

      courses: courses.map(course => {
        const data = stats.get(course.slug);

        return {
          courseSlug: course.slug,
          title: course.title,
          opens: data?.opens ?? blank(),
          uniqueStudents: data?.students.size ?? 0,

          lessons: data
            ? [...data.lessons.values()].map(lesson => ({
                slug: lesson.slug,
                title: titles.get(lesson.slug) ?? lesson.slug,
                opens: lesson.opens,
                uniqueStudents: lesson.students.size
              })).sort((a, b) => b.opens.total - a.opens.total)
            : []
        };
      })
    };
  }
};