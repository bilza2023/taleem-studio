// actions/updateGroup.js

export async function updateGroup(prisma, data = {}) {
  const { courseId, groupId } = data;
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  for (const [name, value] of Object.entries({ courseId, groupId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!title) throw new Error('Group title is required');

  return prisma.$transaction(async tx => {
    const group = await tx.group.findFirst({ where: { id: groupId, courseId } });
    if (!group) throw new Error('Group not found in this course');

    // Slug and sortOrder are not editable through this Action.
    return tx.group.update({
      where: { id: groupId },
      data: { title }
    });
  });
}