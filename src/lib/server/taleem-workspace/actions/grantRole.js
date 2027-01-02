import { Roles } from '../Roles.js';

export async function grantRole(prisma, data = {}) {
  const { teacherId, courseId, role } = data;

  for (const [name, value] of Object.entries({ teacherId, courseId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (typeof role !== 'string' || !Object.hasOwn(Roles, role)) throw new Error('Unknown Role');

  return prisma.$transaction(async tx => {
    const teacher = await tx.admin.findUnique({ where: { id: teacherId } });

    if (!teacher || teacher.accountType !== 'TEACHER') throw new Error('Invalid Teacher account');

    const course = await tx.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error('Course not found');

    return tx.roleAssignment.upsert({
      where: { teacherId_courseId_role: { teacherId, courseId, role } },
      create: { teacherId, courseId, role },
      update: {}
    });
  });
}