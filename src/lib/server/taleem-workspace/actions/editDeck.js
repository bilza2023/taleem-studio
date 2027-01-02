// actions/editDeck.js

export async function editDeck(prisma, data = {}) {
  const { courseId, versionId, authorId, body } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, authorId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  let deck;
  try { deck = typeof body === 'string' ? JSON.parse(body) : body; }
  catch { throw new Error('Invalid deck JSON'); }

  if (!deck || typeof deck !== 'object' || Array.isArray(deck)) throw new Error('Deck must be a JSON object');
  const bodyJson = JSON.stringify(deck);

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'EDITING') throw new Error('Deck version is locked');
    if (version.authorId !== null && version.authorId !== authorId) throw new Error('This version has another author');

    return tx.deckVersion.update({
      where: { id: versionId }, data: { body: bodyJson, authorId }
    });
  });
}