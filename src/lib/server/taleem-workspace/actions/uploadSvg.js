import { validateSvg } from '../helpers/validateSvg.js';

export async function uploadSvg(prisma, data = {}) {
  const { courseId } = data;
  const slug = typeof data.slug === 'string' ? data.slug.trim() : '';

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.svg$/.test(slug)) throw new Error('Invalid SVG slug');

  const body = validateSvg(data.body);

  return prisma.$transaction(async tx => {
    const course = await tx.course.findUnique({ where: { id: courseId } });
    if (!course) throw new Error('Course not found');

    const existing = await tx.svg.findUnique({ where: { slug } });
    if (existing) throw new Error('SVG already exists');

    // SVG remains global. courseId determines authorization scope only.
    return tx.svg.create({ data: { slug, body } });
  });
}