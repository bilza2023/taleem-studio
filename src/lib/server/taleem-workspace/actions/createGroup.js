
export async function createGroup(prisma, data = {}) {
  const { courseId } = data;
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug)) throw new Error('Invalid group slug');
  if (!title) throw new Error('Group title is required');

  return prisma.$transaction(async tx => {
    const course = await tx.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error('Course does not exist');

    const existing = await tx.group.findUnique({ where: { courseId_slug: { courseId, slug } } });
    if (existing) throw new Error('Group slug already exists in this course');

    const { _max } = await tx.group.aggregate({
      where: { courseId }, _max: { sortOrder: true }
    });

    return tx.group.create({
      data: { courseId, slug, title, sortOrder: (_max.sortOrder ?? -1) + 1 }
    });
  });
}