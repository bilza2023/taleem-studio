import { StudentAccount } from "../studentAccount/StudentAccount.js";
import { PublicSyllabus } from "../../public/publicSyllabus/PublicSyllabus.js";

export const StudentCourses = {
  async list(studentId) {
    await StudentAccount.getProfile(studentId);
    return PublicSyllabus.getCourses();
  },

  async get(studentId, courseId) {
    await StudentAccount.getProfile(studentId);
    return PublicSyllabus.getCourse(courseId);
  },

  async getGroups(studentId, courseId) {
    await StudentAccount.getProfile(studentId);
    return PublicSyllabus.getGroups(courseId);
  },

  async getDecks(studentId, groupId) {
    await StudentAccount.getProfile(studentId);
    return PublicSyllabus.getDecks(groupId);
  }
};