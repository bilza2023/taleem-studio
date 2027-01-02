export async function reorderDecks(prisma, data = {}) {
  const { courseId, groupId, deckSlugs } = data;

  for (const [name, value] of Object.entries({ courseId, groupId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!Array.isArray(deckSlugs) || !deckSlugs.every(s => typeof s === 'string' && s.trim())) {
    throw new Error('Invalid deckSlugs');
  }

  if (new Set(deckSlugs).size !== deckSlugs.length) throw new Error('Duplicate deck slugs');

  return prisma.$transaction(async tx => {
    const group = await tx.group.findFirst({ where: { id: groupId, courseId } });
    if (!group) throw new Error('Group not found in this course');

    const decks = await tx.deckLibrary.findMany({ where: { groupId }, select: { slug: true } });
    const existingSlugs = new Set(decks.map(deck => deck.slug));

    if (decks.length !== deckSlugs.length || !deckSlugs.every(slug => existingSlugs.has(slug))) {
      throw new Error('All decks in the group must be provided exactly once');
    }

    for (const [sortOrder, slug] of deckSlugs.entries()) {
      await tx.deckLibrary.update({ where: { slug }, data: { sortOrder } });
    }

    // Published ordering remains unchanged until republication.
    return tx.deckLibrary.findMany({ where: { groupId }, orderBy: { sortOrder: 'asc' } });
  });
}