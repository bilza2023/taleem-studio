import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const str = value => typeof value === "string" ? value.trim() : "";

function isActive(s, now = new Date()) {
  return s.startsAt <= now &&
    !s.cancelledAt &&
    (s.endsAt === null || s.endsAt >= now);
}

function addMonths(date, months) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

export const SuperSubscriptions = {

  async list(filters = {}) {
    const where = {};

    if (filters.courseSlug)
      where.courseSlug = str(filters.courseSlug);

    if (filters.userEmail) {
      const user = await db.user.findUnique({
        where: { email: str(filters.userEmail) }
      });

      if (!user) return [];
      where.userId = user.id;
    }

    const rows = await db.subscription.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, name: true } },
        course: { select: { slug: true, title: true } }
      },
      orderBy: { startsAt: "desc" }
    });

    const now = new Date();
    const result = rows.map(s => ({ ...s, active: isActive(s, now) }));

    return typeof filters.active === "boolean"
      ? result.filter(s => s.active === filters.active)
      : result;
  },

  async grant(input) {
    const userEmail = str(input.userEmail);
    const courseSlug = str(input.courseSlug);
    const lifetime = input.lifetime === true;
    const months = Number(input.months);

    if (!userEmail) fail(400, "Student email is required.");
    if (!courseSlug) fail(400, "Course slug is required.");

    if (!lifetime && (!Number.isInteger(months) || months < 1 || months > 36))
      fail(400, "Subscription duration must be between 1 and 36 months.");

    const amount = input.amount == null ? null : Number(input.amount);

    if (amount !== null && (!Number.isInteger(amount) || amount < 0))
      fail(400, "Invalid subscription amount.");

    return db.$transaction(async tx => {
      const user = await tx.user.findUnique({
        where: { email: userEmail }
      });

      if (!user) fail(404, "Student not found.");

      const course = await tx.course.findUnique({
        where: { slug: courseSlug }
      });

      if (!course) fail(404, "Course not found.");

      const now = new Date();

      const existing = await tx.subscription.findMany({
        where: {
          userId: user.id,
          courseSlug,
          cancelledAt: null
        }
      });

      const active = existing.filter(s => isActive(s, now) || s.startsAt > now);

      if (active.some(s => s.endsAt === null))
        fail(409, "Student already has lifetime access to this Course.");

      const startsAt = active.reduce(
        (latest, s) => s.endsAt > latest ? s.endsAt : latest,
        now
      );

      const endsAt = lifetime ? null : addMonths(startsAt, months);

      return tx.subscription.create({
        data: {
          userId: user.id,
          courseSlug,
          startsAt,
          endsAt,
          amount
        }
      });
    });
  },

  async revoke(subscriptionId) {
    if (!Number.isInteger(subscriptionId) || subscriptionId < 1)
      fail(400, "Invalid Subscription ID.");

    return db.$transaction(async tx => {
      const subscription = await tx.subscription.findUnique({
        where: { id: subscriptionId }
      });

      if (!subscription) fail(404, "Subscription not found.");
      if (subscription.cancelledAt) fail(409, "Subscription already cancelled.");

      return tx.subscription.update({
        where: { id: subscriptionId },
        data: { cancelledAt: new Date() }
      });
    });
  }
};