// actions/submitDeck.js

import { validateDeck } from '../../../taleem-player/specs/validateDeck.js';

export async function submitDeck(prisma, data = {}) {
  const { courseId, versionId, submittedById } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, submittedById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'EDITING') throw new Error('Deck version is locked');
    if (!version.authorId) throw new Error('Deck has no author');
    if (!version.body) throw new Error('Deck has no content');

    let deck;
    try { deck = JSON.parse(version.body); }
    catch { throw new Error('Invalid deck JSON'); }

    const result = validateDeck(deck);
    if (!result.success) {
      throw new Error(result.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n'));
    }

    // TODO: Add shared asset-reference validation.
    return tx.deckVersion.update({
      where: { id: versionId },
      data: { status: 'EXPERT_REVIEW', submittedAt: new Date(), submittedById }
    });
  });
}