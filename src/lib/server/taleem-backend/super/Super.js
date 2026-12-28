import { SuperTeacher } from "./superTeacher/SuperTeacher.js";
import { SuperDeck } from "./superDeck/SuperDeck.js";
import { SuperVersions } from "./superVersions/SuperVersions.js";

import { SuperTeacherManagement } from "./superTeacher/SuperTeacherManagement.js";
import { SuperTeacherQueries } from "./superTeacher/SuperTeacherQueries.js";
import { SuperStudentManagement } from "./superStudent/SuperStudentManagement.js";
import { SuperCourse } from "./superSyllabus/SuperCourse.js";
import { SuperGroup } from "./superSyllabus/SuperGroup.js";
import { SuperSyllabus } from "./superSyllabus/SuperSyllabus.js";
import { SuperMedia } from "./superMedia/SuperMedia.js";
import { SuperSubscriptions } from "./superSubscriptions/SuperSubscriptions.js";
import { SuperInquiries } from "./superInquiries/SuperInquiries.js";
import { SuperEvents } from "./superEvents/SuperEvents.js";
import { SuperAnalytics } from "./superAnalytics/SuperAnalytics.js";
import { SuperDashboard } from "./superDashboard/SuperDashboard.js";

export const Super = {
  ...SuperDashboard,
  ...SuperTeacherManagement,
  ...SuperStudentManagement,

  Teacher: { ...SuperTeacher, ...SuperTeacherQueries },
  Deck: SuperDeck,
  Versions: SuperVersions,
  Syllabus: { ...SuperCourse, ...SuperGroup, ...SuperSyllabus },
  Media: SuperMedia,
  Subscriptions: SuperSubscriptions,
  Inquiries: SuperInquiries,
  Events: SuperEvents,
  Analytics: SuperAnalytics
};