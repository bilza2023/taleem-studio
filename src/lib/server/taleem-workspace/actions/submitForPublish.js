// actions/submitForPublish.js

import { preparePublication } from '../helpers/preparePublication.js';

export async function submitForPublish(prisma, data = {}, audioRoot) {
  const { courseId, versionId, publishSubmittedById } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, publishSubmittedById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: {
        audio: true,
        library: { include: { group: true } }
      }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'RECORDING') throw new Error('Deck is not in Recording Studio');

    await preparePublication(version, audioRoot);

    return tx.deckVersion.update({
      where: { id: versionId },
      data: {
        publishSubmittedAt: new Date(),
        publishSubmittedById,
        status: 'PUBLISH_REVIEW'
      }
    });
  });
}