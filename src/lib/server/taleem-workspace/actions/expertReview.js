// actions/expertReview.js

export async function expertReview(prisma, data = {}) {
  const { courseId, versionId, expertReviewedById, expertDecision } = data;
  const expertOpinion = typeof data.expertOpinion === 'string' ? data.expertOpinion.trim() : '';

  for (const [name, value] of Object.entries({ courseId, versionId, expertReviewedById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!['PASS', 'FAIL'].includes(expertDecision)) throw new Error('Invalid expert decision');
  if (expertDecision === 'FAIL' && !expertOpinion) throw new Error('Rejection reason is required');

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'EXPERT_REVIEW') throw new Error('Deck is not awaiting expert review');
    if (version.authorId === expertReviewedById) throw new Error('Author cannot review their own deck');

    const reviewedVersion = await tx.deckVersion.update({
      where: { id: versionId },
      data: {
        expertDecision, expertOpinion: expertOpinion || null,
        expertReviewedAt: new Date(), expertReviewedById,
        status: expertDecision === 'PASS' ? 'FREEZE_REVIEW' : 'CLOSED'
      }
    });

    if (expertDecision === 'PASS') return { reviewedVersion, activeVersion: reviewedVersion };

    // Expert Fail: preserve history and create an editable successor with the same author.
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

    return { reviewedVersion, activeVersion };
  });
}