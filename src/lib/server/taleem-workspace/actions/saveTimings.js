// actions/saveTimings.js

export async function saveTimings(prisma, data = {}) {
  const { courseId, versionId, audioId } = data;

  for (const [name, value] of Object.entries({ courseId, versionId, audioId })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  }

  let timings;
  try { timings = typeof data.timings === 'string' ? JSON.parse(data.timings) : data.timings; }
  catch { throw new Error('Invalid timings JSON'); }

  return prisma.$transaction(async tx => {
    const version = await tx.deckVersion.findUnique({
      where: { id: versionId },
      include: { library: { include: { group: true } } }
    });

    if (!version || version.library.group.courseId !== courseId) throw new Error('Deck version not found in this course');
    if (version.library.activeVersionId !== versionId) throw new Error('Deck version is not active');
    if (version.status !== 'RECORDING' || !version.frozenAt) throw new Error('Deck must be frozen');
    if (version.audioId !== audioId) throw new Error('Selected audio has changed');

    // Explicitly allow clearing timings.
    if (timings === null) {
      return tx.deckVersion.update({ where: { id: versionId }, data: { timings: null } });
    }

    const deck = JSON.parse(version.body);

    if (timings?.version !== 'presentation-v1' || !Array.isArray(timings.slides)) throw new Error('Invalid timing format');
    if (timings.slides.length !== deck.slides.length) throw new Error('Slide count mismatch');

    function time(value) {
      if (value == null) return null;
      if (!Number.isFinite(value) || value < 0) throw new Error('Invalid timing value');
      return value;
    }

    const slides = timings.slides.map((slide, i) => {
      const expected = deck.slides[i];

      if (slide?.type !== expected.type) throw new Error(`Slide ${i + 1}: type mismatch`);
      if (!Array.isArray(slide.data) || slide.data.length !== expected.data.length) {
        throw new Error(`Slide ${i + 1}: item count mismatch`);
      }

      return {
        type: slide.type,
        start: time(slide.start),
        end: time(slide.end),
        data: slide.data.map((item, j) => {
          if (item?.name !== expected.data[j].name) throw new Error(`Slide ${i + 1}: item ${j + 1} mismatch`);
          return { name: item.name, showAt: time(item.showAt) };
        })
      };
    });

    // Missing timing values are permitted until submission for publication.
    return tx.deckVersion.update({
      where: { id: versionId },
      data: { timings: JSON.stringify({ version: 'presentation-v1', slides }) }
    });
  });
}