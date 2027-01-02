// actions/selectAudio.js

import { stat } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { config } from '../../../config.js';

export async function selectAudio(prisma, data = {}, audioRoot = join(config.contentDir, 'audio')) {
  const { courseId, versionId, audioId } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, audioId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'RECORDING' || !version.frozenAt) throw new Error('Deck must be frozen');

    const audio = await tx.audio.findUnique({ where: { id: audioId } });
    if (!audio) throw new Error('Audio does not exist');

    const root = resolve(audioRoot);
    const filePath = resolve(root, audio.fileName);
    const rel = relative(root, filePath);

    if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) {
      throw new Error('Invalid audio file path');
    }

    const file = await stat(filePath).catch(() => null);
    if (!file?.isFile() || !file.size) throw new Error('Audio file is missing or empty');

    return tx.deckVersion.update({
      where: { id: versionId },
      data: {
        audioId,
        ...(version.audioId !== audioId ? { timings: null } : {})
      }
    });
  });
}