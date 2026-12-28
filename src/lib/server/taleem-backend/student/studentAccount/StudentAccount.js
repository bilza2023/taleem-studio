import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

export const StudentAccount = {
  async getProfile(studentId) {
    if (!Number.isInteger(studentId) || studentId < 1)
      fail(400, "Invalid Student ID.");

    const student = await db.user.findUnique({
      where: { id: studentId },
      select: { id: true, email: true, name: true, createdAt: true }
    });

    if (!student) fail(404, "Student not found.");
    return student;
  }
};