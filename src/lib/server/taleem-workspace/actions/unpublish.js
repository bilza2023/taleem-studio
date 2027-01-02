// actions/unpublish.js

export async function unpublish(prisma, data = {}) {
  const { courseId, librarySlug, withdrawnById } = data;

  for (const [name, value] of Object.entries({ courseId, withdrawnById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (typeof librarySlug !== 'string' || !librarySlug.trim()) throw new Error('Invalid librarySlug');

  return prisma.$transaction(async tx => {
    const publication = await tx.publicLibrary.findUnique({
      where: { librarySlug },
      include: { group: true }
    });

    if (!publication || publication.group.courseId !== courseId) {
      throw new Error('Publication not found in this course');
    }

    if (publication.withdrawnAt) throw new Error('Publication is already withdrawn');

    // Withdraw the public presentation without modifying production history.
    return tx.publicLibrary.update({
      where: { librarySlug },
      data: {
        withdrawnAt: new Date(),
        withdrawnById
      }
    });
  });
}