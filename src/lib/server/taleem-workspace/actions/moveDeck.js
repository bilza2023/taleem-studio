// actions/moveDeck.js

export async function moveDeck(prisma, data = {}) {
  const { sourceCourseId, targetCourseId, librarySlug, targetGroupId } = data;

  for (const [name, value] of Object.entries({ sourceCourseId, targetCourseId, targetGroupId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (typeof librarySlug !== 'string' || !librarySlug.trim()) throw new Error('Invalid librarySlug');

  return prisma.$transaction(async tx => {
    const deck = await tx.deckLibrary.findUnique({
      where: { slug: librarySlug },
      include: { group: true, activeVersion: true, publication: true }
    });

    if (!deck || deck.group.courseId !== sourceCourseId) throw new Error('Source deck not found');

    const target = await tx.group.findFirst({
      where: { id: targetGroupId, courseId: targetCourseId }
    });

    if (!target) throw new Error('Target group not found');
    if (deck.groupId === targetGroupId) return deck;

    if (['EXPERT_REVIEW', 'FREEZE_REVIEW', 'PUBLISH_REVIEW'].includes(deck.activeVersion?.status)) {
      throw new Error('Cannot move a deck awaiting review');
    }

    // Temporary safeguard until we finalize published-content relocation rules.
    if (deck.publication) throw new Error('Cannot move a deck with publication history');

    const { _max } = await tx.deckLibrary.aggregate({
      where: { groupId: targetGroupId }, _max: { sortOrder: true }
    });

    return tx.deckLibrary.update({
      where: { slug: librarySlug },
      data: {
        groupId: targetGroupId,
        sortOrder: (_max.sortOrder ?? -1) + 1
      }
    });
  });
}