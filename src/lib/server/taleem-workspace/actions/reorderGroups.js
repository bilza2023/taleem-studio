// actions/reorderGroups.js

export async function reorderGroups(prisma, data = {}) {
  const { courseId, groupIds } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');

  if (!Array.isArray(groupIds) || !groupIds.every(id => Number.isInteger(id) && id > 0)) {
    throw new Error('Invalid groupIds');
  }

  if (new Set(groupIds).size !== groupIds.length) throw new Error('Duplicate group IDs');

  return prisma.$transaction(async tx => {
    const course = await tx.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error('Course not found');

    const groups = await tx.group.findMany({ where: { courseId }, select: { id: true } });
    const existingIds = new Set(groups.map(group => group.id));

    if (groups.length !== groupIds.length || !groupIds.every(id => existingIds.has(id))) {
      throw new Error('All groups in the course must be provided exactly once');
    }

    for (const [sortOrder, id] of groupIds.entries()) {
      await tx.group.update({ where: { id }, data: { sortOrder } });
    }

    return tx.group.findMany({ where: { courseId }, orderBy: { sortOrder: 'asc' } });
  });
}