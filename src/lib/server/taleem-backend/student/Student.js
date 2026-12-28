import { StudentAccount } from "./student/studentAccount/StudentAccount.js";
import { StudentCourses } from "./student/studentCourses/StudentCourses.js";
import { StudentLibrary } from "./student/studentLibrary/StudentLibrary.js";
import { StudentSubscriptions } from "./student/studentSubscriptions/StudentSubscriptions.js";
import { StudentInquiries } from "./student/studentInquiries/StudentInquiries.js";

export const Student = {
  ...StudentAccount,

  Courses: StudentCourses,
  Library: StudentLibrary,
  Subscriptions: StudentSubscriptions,
  Inquiries: StudentInquiries
};