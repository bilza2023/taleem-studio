
export async function createCourse(prisma, data = {}) {
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug)) throw new Error('Invalid course slug');
  if (!title) throw new Error('Course title is required');

  const existing = await prisma.course.findUnique({ where: { slug } });
  if (existing) throw new Error('Course slug already exists');

  return prisma.course.create({ data: { slug, title } });
}