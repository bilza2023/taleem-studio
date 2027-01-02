// actions/uploadAudio.js

import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../../../config.js';

export async function uploadAudio(prisma, data = {}, audioRoot = join(config.contentDir, 'audio')) {
  const { courseId, versionId, createdById, audioBytes } = data;
  const remarks = typeof data.remarks === 'string' ? data.remarks.trim() : '';

  for (const [name, value] of Object.entries({ courseId, versionId, createdById })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  if (!(audioBytes instanceof Uint8Array) || !audioBytes.length) throw new Error('Audio data is required');

  let createdPath;
  try {
    return await prisma.$transaction(async tx => {
      const version = await tx.deckVersion.findUnique({
        where: { id: versionId },
        include: { library: { include: { group: { include: { course: true } } } } }
      });

      if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
      if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
      if (version.status !== 'RECORDING' || !version.frozenAt) throw new Error('Deck must be frozen');

      const courseSlug = version.library.group.course.slug;
      const groupSlug = version.library.group.slug;
      const slug = version.librarySlug;

      if (![courseSlug, groupSlug, slug].every(s => /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(s))) {
        throw new Error('Invalid audio storage address');
      }

      const { _max } = await tx.audio.aggregate({
        where: { courseSlug, groupSlug, slug }, _max: { number: true }
      });

      let number = (_max.number ?? 0) + 1;
      await mkdir(join(audioRoot, courseSlug, groupSlug), { recursive: true });

      // Exclusive creation prevents overwriting any existing recording.
      while (true) {
        const fileName = `${courseSlug}/${groupSlug}/${slug}_v${String(number).padStart(3, '0')}.opus`;
        const filePath = join(audioRoot, fileName);

        let handle;
        try { handle = await open(filePath, 'wx'); }
        catch (error) {
          if (error.code === 'EEXIST') { number++; continue; }
          throw error;
        }

        createdPath = filePath;
        try { await handle.writeFile(audioBytes); }
        finally { await handle.close(); }

        // Store the existing recorder's bytes without transcoding.
        // Full audio-format validation is still required before publication.
        return tx.audio.create({
          data: {
            fileName, courseSlug, groupSlug, slug, number,
            originLibrarySlug: slug, createdById, remarks: remarks || null
          }
        });
      }
    });
  } catch (error) {
    if (createdPath) await rm(createdPath, { force: true });
    throw error;
  }
}