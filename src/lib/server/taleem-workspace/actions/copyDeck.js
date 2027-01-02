// actions/copyDeck.js

export async function copyDeck(prisma, data = {}) {
  const { sourceCourseId, sourceVersionId, targetCourseId, targetGroupId } = data;
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  for (const [name, value] of Object.entries({ sourceCourseId, sourceVersionId, targetCourseId, targetGroupId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug)) throw new Error('Invalid deck slug');
  if (!title) throw new Error('Deck title is required');

  return prisma.$transaction(async tx => {
    const source = await tx.deckVersion.findUnique({
      where: { id: sourceVersionId },
      include: { library: { include: { group: true } } }
    });

    if (!source || source.library.group.courseId !== sourceCourseId) throw new Error('Source deck not found');
    if (!source.body) throw new Error('Source deck has no content');

    const target = await tx.group.findFirst({
      where: { id: targetGroupId, courseId: targetCourseId }
    });

    if (!target) throw new Error('Target group not found');
    if (await tx.deckLibrary.findUnique({ where: { slug } })) throw new Error('Deck slug already exists');

    const { _max } = await tx.deckLibrary.aggregate({
      where: { groupId: targetGroupId }, _max: { sortOrder: true }
    });

    await tx.deckLibrary.create({
      data: { slug, title, groupId: targetGroupId, sortOrder: (_max.sortOrder ?? -1) + 1 }
    });

    // Independent draft: copy visuals only, not authorship, approvals, audio or timings.
    const version = await tx.deckVersion.create({
      data: { librarySlug: slug, number: 1, body: source.body, status: 'EDITING' }
    });

    return tx.deckLibrary.update({
      where: { slug },
      data: { activeVersionId: version.id },
      include: { activeVersion: true }
    });
  });
}