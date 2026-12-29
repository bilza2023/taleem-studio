import { StudentAccount } from "./studentAccount/StudentAccount.js";
import { StudentCourses } from "./studentCourses/StudentCourses.js";
import { StudentLibrary } from "./studentLibrary/StudentLibrary.js";
import { StudentSubscriptions } from "./studentSubscriptions/StudentSubscriptions.js";
import { StudentInquiries } from "./studentInquiries/StudentInquiries.js";

export const Student = {
  ...StudentAccount,
  Courses: StudentCourses,
  Library: StudentLibrary,
  Subscriptions: StudentSubscriptions,
  Inquiries: StudentInquiries
};
