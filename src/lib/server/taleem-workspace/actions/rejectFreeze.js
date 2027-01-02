// actions/rejectFreeze.js

export async function rejectFreeze(prisma, data = {}) {
  const { courseId, versionId, productionReviewedById } = data;
  const productionOpinion = typeof data.productionOpinion === 'string' ? data.productionOpinion.trim() : '';

  for (const [name, value] of Object.entries({ courseId, versionId, productionReviewedById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!productionOpinion) throw new Error('Rejection reason is required');

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'FREEZE_REVIEW') throw new Error('Deck is not awaiting freeze');

    const rejectedVersion = await tx.deckVersion.update({
      where: { id: versionId },
      data: {
        productionRejectedAt: new Date(),
        productionReviewedById,
        productionOpinion,
        status: 'CLOSED'
      }
    });

    const activeVersion = await tx.deckVersion.create({
      data: {
        librarySlug: version.librarySlug,
        number: version.number + 1,
        body: version.body,
        authorId: version.authorId,
        status: 'EDITING'
      }
    });

    await tx.deckLibrary.update({
      where: { slug: version.librarySlug },
      data: { activeVersionId: activeVersion.id }
    });

    return { rejectedVersion, activeVersion };
  });
}