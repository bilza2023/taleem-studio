import { lstat, mkdtemp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../../../config.js';
import { findAssetReferences } from '../helpers/findAssetReferences.js';

export async function deleteImage(prisma, data = {}, imageRoot = config.imageDir) {
  const { slug } = data;

  if (typeof slug !== 'string' || !slug.trim()) throw new Error('Invalid image slug');

  let tempDir, filePath, backupPath, originalMoved = false;
  let result;

  try {
    result = await prisma.$transaction(async tx => {
      const image = await tx.image.findUnique({ where: { slug } });
      if (!image) throw new Error('Image not found');

      const refs = await findAssetReferences(tx, [slug, image.fileName]);
      if (refs.versions.length || refs.publications.length) throw new Error('Image is referenced by existing content');

      if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(png|jpe?g|webp|gif)$/i.test(image.fileName)) {
        throw new Error('Invalid image filename');
      }

      filePath = join(imageRoot, image.fileName);

      const file = await lstat(filePath).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });

      if (file) {
        if (!file.isFile()) throw new Error('Invalid image file');

        tempDir = await mkdtemp(join(imageRoot, '.delete-'));
        backupPath = join(tempDir, 'original');

        await rename(filePath, backupPath);
        originalMoved = true;
      }

      return tx.image.delete({ where: { slug } });
    });
  } catch (error) {
    if (originalMoved) await rename(backupPath, filePath);
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
    throw error;
  }

  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true })
      .catch(error => console.warn('Image deleted; backup cleanup failed:', error.message));
  }

  return result;
}