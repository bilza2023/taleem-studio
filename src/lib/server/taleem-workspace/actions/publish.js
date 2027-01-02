// actions/publish.js

import { preparePublication } from '../helpers/preparePublication.js';

export async function publish(prisma, data = {}, audioRoot) {
  const { courseId, versionId, publishedById } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, publishedById })) {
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
    if (version.status !== 'PUBLISH_REVIEW') throw new Error('Deck is not awaiting publication');

    const presentation = await preparePublication(version, audioRoot);
    const publishedAt = new Date();

    const publicData = {
      deckVersionId: versionId,
      groupId: version.library.groupId,
      title: version.library.title,
      sortOrder: version.library.sortOrder,
      body: JSON.stringify(presentation),
      audioId: version.audioId,
      audioFileName: version.audio.fileName,
      publishedAt,
      withdrawnAt: null,
      withdrawnById: null
    };

    const publication = await tx.publicLibrary.upsert({
      where: { librarySlug: version.librarySlug },
      create: { librarySlug: version.librarySlug, ...publicData },
      update: publicData
    });

    const publishedVersion = await tx.deckVersion.update({
      where: { id: versionId },
      data: { publishedAt, publishedById, status: 'PUBLISHED' }
    });

    // Publication ends the production cycle. Only Improve opens another.
    await tx.deckLibrary.update({
      where: { slug: version.librarySlug },
      data: { activeVersionId: null }
    });

    return { publishedVersion, publication };
  });
}