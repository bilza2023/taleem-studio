// actions/updateDeck.js

export async function updateDeck(prisma, data = {}) {
  const { courseId, librarySlug } = data;
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (typeof librarySlug !== 'string' || !librarySlug.trim()) throw new Error('Invalid librarySlug');
  if (!title) throw new Error('Deck title is required');

  return prisma.$transaction(async tx => {
    const deck = await tx.deckLibrary.findFirst({
      where: { slug: librarySlug, group: { courseId } }
    });

    if (!deck) throw new Error('Deck not found in this course');

    // Update syllabus metadata only.
    // PublicLibrary retains its published title until the next publication.
    return tx.deckLibrary.update({
      where: { slug: librarySlug },
      data: { title }
    });
  });
}