import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const SELECT = {
  id: true,
  email: true,
  name: true,
  createdAt: true
};

export const SuperStudentManagement = {

  async getStudents(filters = {}) {
    const where = {};
    const search = typeof filters.search === "string"
      ? filters.search.trim()
      : "";

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } }
      ];
    }

    return db.user.findMany({
      where,
      select: SELECT,
      orderBy: { createdAt: "desc" }
    });
  },

  async getStudent(studentId) {
    if (!Number.isInteger(studentId) || studentId < 1)
      fail(400, "Invalid Student ID.");

    const student = await db.user.findUnique({
      where: { id: studentId },
      select: SELECT
    });

    if (!student) fail(404, "Student not found.");
    return student;
  }
};