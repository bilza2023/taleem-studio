import { db } from "../../db.js";
import { fail, canTeach } from "../../access.js";
import { shape } from "../../system/index.js";
import { hasActiveSubscription } from "../../modules/subscription.js";
import { trackEvent } from "../../modules/analytics.js";

const SAMPLE_TAG = "pinned";

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

function parseList(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function canOpen(userId, courseSlug) {
  const course = await db.course.findUnique({
    where: { slug: courseSlug },
    select: { access: true }
  });

  if (!course) return false;
  if (course.access === "OPEN") return true;
  if (!userId) return false;
  if (course.access === "MEMBERS") return true;
  if (course.access === "SUBSCRIPTION") {
    return hasActiveSubscription(userId, courseSlug);
  }

  return false;
}

// Application action: open a lesson in the universal player.
export async function play(input, ctx) {
  const slug = str(input.slug);
  if (!slug) fail(400, "slug is required.");

  const item = await db.library.findUnique({ where: { slug } });
  if (!item) fail(404, "Item not found.");

  const isTeacher = canTeach(ctx, item.courseSlug);

  if (!isTeacher) {
    if (item.status !== "PUBLISHED") fail(404, "Item not found.");

    const isSample = parseList(item.tags).includes(SAMPLE_TAG);

    if (!isSample && !(await canOpen(ctx.user?.id ?? null, item.courseSlug))) {
      if (!ctx.user) fail(401, "Please log in to open this lesson.");
      fail(403, "A subscription is required for this course.");
    }
  }

  // Internal analytics: only successful lesson openings are recorded.
  try {
    await trackEvent("lesson.open", {
      slug,
      courseSlug: item.courseSlug,
      role: ctx.admin ? "admin" : "user",
      userId: ctx.admin?.id ?? ctx.user?.id ?? null
    });
  } catch (error) {
    console.error("[player] Analytics failed:", error);
  }

  return shape(item);
}