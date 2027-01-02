// actions/Improve.js

export async function Improve(prisma, data = {}) {
  const { courseId, librarySlug, improvementType = 'DECK' } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (!librarySlug || typeof librarySlug !== 'string') throw new Error('Invalid librarySlug');
  if (!['DECK', 'AUDIO', 'TIMINGS'].includes(improvementType)) throw new Error('Invalid improvement type');

  return prisma.$transaction(async tx => {
    const library = await tx.deckLibrary.findUnique({
      where: { slug: librarySlug },
      include: {
        group: true,
        publication: { include: { deckVersion: true } }
      }
    });

    if (!library || library.group.courseId !== courseId) throw new Error('Deck not found in this course');
    if (library.activeVersionId !== null) throw new Error('Deck already has an active working version');

    const version = library.publication?.deckVersion;

    if (!version || version.librarySlug !== librarySlug || version.status !== 'PUBLISHED') {
      throw new Error('No published version available');
    }

    const { _max } = await tx.deckVersion.aggregate({
      where: { librarySlug }, _max: { number: true }
    });

    // Proposed modes: visual improvement by default; audio/timing-only
    // improvements retain the previously approved visuals.
    const retainVisualApproval = improvementType !== 'DECK';
    const retainRecording = improvementType === 'TIMINGS';

    const activeVersion = await tx.deckVersion.create({
      data: {
        librarySlug,
        number: (_max.number ?? 0) + 1,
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

        audioId: retainRecording ? version.audioId : null,
        timings: retainRecording ? version.timings : null
      }
    });

    await tx.deckLibrary.update({
      where: { slug: librarySlug },
      data: { activeVersionId: activeVersion.id }
    });

    // The existing publication remains completely untouched.
    return activeVersion;
  });
}