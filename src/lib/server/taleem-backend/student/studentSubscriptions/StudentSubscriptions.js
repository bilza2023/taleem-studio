import db from "../../../db.js";
import { fail } from "../../../system/fail.js";
import { StudentAccount } from "../studentAccount/StudentAccount.js";

const select = {
  id: true, userId: true, courseSlug: true, startsAt: true,
  endsAt: true, cancelledAt: true,
  course: { select: { slug: true, title: true } }
};

function shape(subscription, now = new Date()) {
  return {
    ...subscription,
    active: subscription.startsAt <= now &&
      !subscription.cancelledAt &&
      (subscription.endsAt === null || subscription.endsAt >= now)
  };
}

export async function hasActiveSubscription(studentId, courseSlug) {
  const now = new Date();
  return !!(await db.subscription.findFirst({
    where: {
      userId: studentId, courseSlug, cancelledAt: null,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gte: now } }]
    }
  }));
}

export const StudentSubscriptions = {
  async list(studentId) {
    await StudentAccount.getProfile(studentId);
    const rows = await db.subscription.findMany({
      where: { userId: studentId },
      select,
      orderBy: [{ startsAt: "desc" }, { id: "desc" }]
    });
    const now = new Date();
    return rows.map(row => shape(row, now));
  },

  async get(studentId, subscriptionId) {
    await StudentAccount.getProfile(studentId);

    if (!Number.isInteger(subscriptionId) || subscriptionId < 1)
      fail(400, "Invalid Subscription ID.");

    const subscription = await db.subscription.findFirst({
      where: { id: subscriptionId, userId: studentId },
      select
    });

    if (!subscription) fail(404, "Subscription not found.");
    return shape(subscription);
  }
};