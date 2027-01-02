// helpers/preparePublication.js
// Shared validation for submitForPublish and publish.

import { stat } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { config } from '../../../config.js';
import { injectPresentation } from '../../../presentation/index.js';
import { validateDeck } from '../../../taleem-player/specs/validateDeck.js';

export async function preparePublication(version, audioRoot = join(config.contentDir, 'audio')) {
  if (!version.frozenAt || version.expertDecision !== 'PASS') throw new Error('Deck is not approved and frozen');
  if (!version.audioId || !version.audio) throw new Error('Audio is required');
  if (!version.body || !version.timings) throw new Error('Deck content and timings are required');

  const root = resolve(audioRoot);
  const filePath = resolve(root, version.audio.fileName);
  const rel = relative(root, filePath);

  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) {
    throw new Error('Invalid audio file path');
  }

  const file = await stat(filePath).catch(() => null);
  if (!file?.isFile() || !file.size) throw new Error('Audio file is missing or empty');

  const deck = JSON.parse(version.body);
  const timings = JSON.parse(version.timings);

  if (timings?.version !== 'presentation-v1' || !Array.isArray(timings.slides) || !timings.slides.length) {
    throw new Error('Invalid timings');
  }

  const validTime = t => Number.isFinite(t) && t >= 0;

  let previousEnd = 0;

  for (const [i, slide] of timings.slides.entries()) {
    if (!validTime(slide.start) || !validTime(slide.end) || slide.end <= slide.start) {
      throw new Error(`Slide ${i + 1}: incomplete or invalid timing`);
    }

    if (Math.abs(slide.start - previousEnd) > 0.000001) {
      throw new Error(`Slide ${i + 1}: timeline is not continuous`);
    }

    if (!Array.isArray(slide.data) || !slide.data.every(item =>
      validTime(item.showAt) && item.showAt >= slide.start && item.showAt < slide.end
    )) {
      throw new Error(`Slide ${i + 1}: incomplete or invalid item timings`);
    }

    previousEnd = slide.end;
  }

  // Existing helper validates matching deck structure and injects timings.
  const presentation = injectPresentation(deck, timings);
  presentation.audio = version.audio.fileName;

  const result = validateDeck(presentation);
  if (!result.success) {
    throw new Error(result.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n'));
  }

  // TODO: Validate audio decoding and duration against the final timing.
  return presentation;
}