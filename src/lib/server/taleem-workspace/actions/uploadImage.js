import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../../../config.js';
import { validateImage } from '../helpers/validateImage.js';

export async function uploadImage(prisma, data = {}, imageRoot = config.imageDir) {
  const { slug, imageBytes } = data;
  const bytes = validateImage(slug, imageBytes);

  let createdPath;

  try {
    return await prisma.$transaction(async tx => {
      if (await tx.image.findUnique({ where: { slug } })) {
        throw new Error('Image already exists');
      }

      await mkdir(imageRoot, { recursive: true });

      const filePath = join(imageRoot, slug);
      const handle = await open(filePath, 'wx');

      createdPath = filePath;

      try { await handle.writeFile(bytes); }
      finally { await handle.close(); }

      return tx.image.create({
        data: { slug, fileName: slug }
      });
    });
  } catch (error) {
    if (createdPath) await rm(createdPath, { force: true });
    throw error;
  }
}