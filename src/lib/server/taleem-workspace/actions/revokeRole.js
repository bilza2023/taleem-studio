export async function revokeRole(prisma, data = {}) {
  const { teacherId, courseId, role } = data;

  for (const [name, value] of Object.entries({ teacherId, courseId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (typeof role !== 'string' || !role.trim()) throw new Error('Invalid Role');

  const where = { teacherId_courseId_role: { teacherId, courseId, role } };

  return prisma.$transaction(async tx => {
    const assignment = await tx.roleAssignment.findUnique({ where });
    if (!assignment) throw new Error('Role assignment not found');

    return tx.roleAssignment.delete({ where });
  });
}