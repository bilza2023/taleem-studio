import { validateSvg } from '../helpers/validateSvg.js';
import { findAssetReferences } from '../helpers/findAssetReferences.js';

export async function updateSvg(prisma, data = {}) {
  const { courseId, versionId, slug } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (typeof slug !== 'string' || !slug.trim()) throw new Error('Invalid SVG slug');
  if (versionId != null && (!Number.isInteger(versionId) || versionId < 1)) throw new Error('Invalid versionId');

  const body = validateSvg(data.body);

  return prisma.$transaction(async tx => {
    if (!await tx.course.findUnique({ where: { id: courseId } })) throw new Error('Course not found');
    if (!await tx.svg.findUnique({ where: { slug } })) throw new Error('SVG not found');

    const refs = await findAssetReferences(tx, slug);

    if (refs.publications.length) throw new Error('SVG is used in published content');

    if (refs.versions.length) {
      if (!versionId || refs.versions.some(v => v.id !== versionId)) {
        throw new Error('SVG is used by another deck version');
      }

      const version = await tx.deckVersion.findUnique({
        where: { id: versionId },
        include: { library: { include: { group: true } } }
      });

      if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
      if (version.library.activeVersionId !== versionId || version.status !== 'EDITING') {
        throw new Error('SVG is used by a locked or historical deck version');
      }
    }

    // Allowed: unused SVG or used exclusively by the current editable version.
    return tx.svg.update({ where: { slug }, data: { body } });
  });
}