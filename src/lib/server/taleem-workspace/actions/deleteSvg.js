import { findAssetReferences } from '../helpers/findAssetReferences.js';

export async function deleteSvg(prisma, data = {}) {
  const { slug } = data;

  if (typeof slug !== 'string' || !slug.trim()) throw new Error('Invalid SVG slug');

  return prisma.$transaction(async tx => {
    const svg = await tx.svg.findUnique({ where: { slug } });
    if (!svg) throw new Error('SVG not found');

    const refs = await findAssetReferences(tx, slug);

    if (refs.versions.length || refs.publications.length) {
      throw new Error('SVG is referenced by existing content');
    }

    return tx.svg.delete({ where: { slug } });
  });
}