
// actions/rejectPublish.js

export async function rejectPublish(prisma, data = {}) {
  const { courseId, versionId, publishRejectedById, publishRejectReason } = data;
  const publishOpinion = typeof data.publishOpinion === 'string' ? data.publishOpinion.trim() : '';

  for (const [name, value] of Object.entries({ courseId, versionId, publishRejectedById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!['DECK', 'AUDIO', 'TIMINGS'].includes(publishRejectReason)) throw new Error('Invalid rejection type');
  if (!publishOpinion) throw new Error('Rejection reason is required');

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'PUBLISH_REVIEW') throw new Error('Deck is not awaiting publication');

    const rejectedVersion = await tx.deckVersion.update({
      where: { id: versionId },
      data: {
        publishRejectedAt: new Date(),
        publishRejectedById,
        publishRejectReason,
        publishOpinion,
        status: 'CLOSED'
      }
    });

    const retainVisualApproval = publishRejectReason !== 'DECK';
    const retainRecording = publishRejectReason === 'TIMINGS';

    const activeVersion = await tx.deckVersion.create({
      data: {
        librarySlug: version.librarySlug,
        number: version.number + 1,
        body: version.body,
        authorId: version.authorId,
        status: retainVisualApproval ? 'RECORDING' : 'EDITING',

        ...(retainVisualApproval ? {
          submittedAt: version.submittedAt,
          submittedById: version.submittedById,
          expertDecision: version.expertDecision,
          expertOpinion: version.expertOpinion,
          expertReviewedAt: version.expertReviewedAt,
          expertReviewedById: version.expertReviewedById,
          frozenAt: version.frozenAt,
          productionOpinion: version.productionOpinion,
          productionReviewedById: version.productionReviewedById
        } : {}),

        // TIMINGS rejection retains the recording and timings for correction.
        audioId: retainRecording ? version.audioId : null,
        timings: retainRecording ? version.timings : null
      }
    });

    await tx.deckLibrary.update({
      where: { slug: version.librarySlug },
      data: { activeVersionId: activeVersion.id }
    });

    return { rejectedVersion, activeVersion };
  });
}