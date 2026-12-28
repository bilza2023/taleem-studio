import { SuperTeacherManagement } from "../../super/superTeacher/SuperTeacherManagement.js";
import { SuperTeacherQueries } from "../../super/superTeacher/SuperTeacherQueries.js";
import { fail } from "../../../system/fail.js";

async function getProfile(teacherId) {
  const teacher = await SuperTeacherManagement.getTeacher(teacherId);
  if (!teacher.isActive) fail(403, "Teacher is inactive.");
  return teacher;
}

export const TeacherAccount = {
  getProfile,

  async getDashboard(teacherId) {
    await getProfile(teacherId);
    return SuperTeacherQueries.getDashboard(teacherId);
  }
};