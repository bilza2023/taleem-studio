

export async function createDeck(prisma, data = {}) {
  const { courseId, groupId } = data;
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (!Number.isInteger(groupId) || groupId < 1) throw new Error('Invalid groupId');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug)) throw new Error('Invalid deck slug');
  if (!title) throw new Error('Deck title is required');

  return prisma.$transaction(async tx => {
    const group = await tx.group.findFirst({ where: { id: groupId, courseId } });
    if (!group) throw new Error('Group does not belong to this course');

    const existing = await tx.deckLibrary.findUnique({ where: { slug } });
    if (existing) throw new Error('Deck slug already exists');

    const { _max } = await tx.deckLibrary.aggregate({
      where: { groupId }, _max: { sortOrder: true }
    });

    await tx.deckLibrary.create({
      data: { slug, title, groupId, sortOrder: (_max.sortOrder ?? -1) + 1 }
    });

    const version = await tx.deckVersion.create({
      data: { librarySlug: slug, number: 1, body: null, status: 'EDITING' }
    });

    return tx.deckLibrary.update({
      where: { slug }, data: { activeVersionId: version.id },
      include: { activeVersion: true }
    });
  });
}