export async function deleteDeck(prisma, data = {}) {
  const { courseId, librarySlug } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (typeof librarySlug !== 'string' || !librarySlug.trim()) throw new Error('Invalid librarySlug');

  return prisma.$transaction(async tx => {
    const deck = await tx.deckLibrary.findUnique({
      where: { slug: librarySlug },
      include: { group: true, versions: true, publication: true }
    });

    if (!deck || deck.group.courseId !== courseId) throw new Error('Deck not found in this course');
    if (deck.publication) throw new Error('Deck has publication history');

    // For now, only never-submitted drafts may be deleted.
    if (deck.versions.length !== 1) throw new Error('Deck has version history');

    const version = deck.versions[0];

    if (version.id !== deck.activeVersionId || version.status !== 'EDITING' || version.submittedAt) {
      throw new Error('Only an unsubmitted active draft may be deleted');
    }

    await tx.deckLibrary.update({
      where: { slug: librarySlug },
      data: { activeVersionId: null }
    });

    await tx.deckVersion.delete({ where: { id: version.id } });

    return tx.deckLibrary.delete({ where: { slug: librarySlug } });
  });
}