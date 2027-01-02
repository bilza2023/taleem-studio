import { mkdtemp, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../../../config.js';
import { validateImage } from '../helpers/validateImage.js';
import { findAssetReferences } from '../helpers/findAssetReferences.js';

export async function updateImage(prisma, data = {}, imageRoot = config.imageDir) {
  const { slug, imageBytes } = data;

  if (typeof slug !== 'string' || !slug.trim()) throw new Error('Invalid image slug');

  let tempDir, filePath, backupPath, originalMoved = false;
  let result;

  try {
    result = await prisma.$transaction(async tx => {
      const image = await tx.image.findUnique({ where: { slug } });
      if (!image) throw new Error('Image not found');

      const refs = await findAssetReferences(tx, [slug, image.fileName]);
      if (refs.versions.length || refs.publications.length) throw new Error('Image is referenced by existing content');

      const bytes = validateImage(image.fileName, imageBytes);

      filePath = join(imageRoot, image.fileName);
      tempDir = await mkdtemp(join(imageRoot, '.update-'));
      backupPath = join(tempDir, 'original');

      const replacementPath = join(tempDir, 'replacement');
      await writeFile(replacementPath, bytes);

      await rename(filePath, backupPath);
      originalMoved = true;
      await rename(replacementPath, filePath);

      return tx.image.update({
        where: { slug },
        data: { updatedAt: new Date() }
      });
    });
  } catch (error) {
    if (originalMoved) await rename(backupPath, filePath);
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
    throw error;
  }

  await rm(tempDir, { recursive: true, force: true })
    .catch(error => console.warn('Image updated; backup cleanup failed:', error.message));

  return result;
}