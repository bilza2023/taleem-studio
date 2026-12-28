import db from "../../../db.js";
import { CourseAccess, LibraryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { shape } from "../../../system/utils.js";
import { StudentAccount } from "../../student/studentAccount/StudentAccount.js";
import { hasActiveSubscription } from "../../student/studentSubscriptions/StudentSubscriptions.js";
import { PublicSyllabus } from "../publicSyllabus/PublicSyllabus.js";

async function getLesson(libraryId, studentId = null, expectedType = null) {
  if (typeof libraryId !== "string" || !libraryId.trim())
    fail(400, "Invalid Library ID.");

  if (studentId !== null) await StudentAccount.getProfile(studentId);

  const row = await db.library.findFirst({
    where: {
      slug: libraryId,
      status: LibraryStatus.PUBLISHED,
      ...(expectedType !== null ? { type: expectedType } : {}),
      group: { is: { course: { is: { isActive: true } } } }
    },
    select: {
      slug: true, title: true, description: true, thumbnail: true,
      type: true, status: true, body: true, meta: true,
      courseSlug: true, groupSlug: true, sortOrder: true,
      allowCommunication: true, tags: true,
      createdAt: true, updatedAt: true,
      group: { select: { course: { select: { access: true } } } }
    }
  });

  if (!row) fail(404, "Lesson not found.");

  const { group, ...data } = row;
  const lesson = shape(data);
  const access = group.course.access;

  if (lesson.tags.includes("pinned") || access === CourseAccess.OPEN)
    return lesson;

  if (studentId === null) fail(401, "Please log in.");

  if (access === CourseAccess.MEMBERS) return lesson;

  if (access === CourseAccess.SUBSCRIPTION &&
      await hasActiveSubscription(studentId, lesson.courseSlug))
    return lesson;

  fail(403, "An active subscription is required.");
}

export const PublicLibrary = {
  getLesson,
  play: getLesson,

  async getPinned() {
    return PublicSyllabus.getPublishedDecks({
      courseSlug: "blog", tag: "pinned"
    });
  }
};