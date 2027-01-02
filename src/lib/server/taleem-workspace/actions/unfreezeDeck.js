// actions/unfreezeDeck.js

export async function unfreezeDeck(prisma, data = {}) {
  const { courseId, versionId, unfrozenById } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, unfrozenById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'RECORDING' || !version.frozenAt) throw new Error('Deck cannot be unfrozen in its current state');

    const closedVersion = await tx.deckVersion.update({
      where: { id: versionId },
      data: { unfrozenAt: new Date(), unfrozenById, status: 'CLOSED' }
    });

    // Preserve the old approval, audio and timings in history.
    // The successor starts with editable visuals and no approvals or selected audio.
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

    return { closedVersion, activeVersion };
  });
}