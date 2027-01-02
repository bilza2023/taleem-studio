// actions/deleteGroup.js

export async function deleteGroup(prisma, data = {}) {
  const { courseId, groupId } = data;

  for (const [name, value] of Object.entries({ courseId, groupId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  return prisma.$transaction(async tx => {
    const group = await tx.group.findFirst({
      where: { id: groupId, courseId },
      include: { _count: { select: { decks: true, publications: true } } }
    });

    if (!group) throw new Error('Group not found in this course');
    if (group._count.decks > 0) throw new Error('Group contains decks');
    if (group._count.publications > 0) throw new Error('Group contains publications');

    return tx.group.delete({ where: { id: groupId } });
  });
}