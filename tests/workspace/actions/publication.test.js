import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve, join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';

import { createCourse } from '../../../src/lib/server/taleem-workspace/actions/createCourse.js';
import { createGroup } from '../../../src/lib/server/taleem-workspace/actions/createGroup.js';
import { createDeck } from '../../../src/lib/server/taleem-workspace/actions/createDeck.js';
import { editDeck } from '../../../src/lib/server/taleem-workspace/actions/editDeck.js';
import { submitDeck } from '../../../src/lib/server/taleem-workspace/actions/submitDeck.js';
import { expertReview } from '../../../src/lib/server/taleem-workspace/actions/expertReview.js';
import { freezeDeck } from '../../../src/lib/server/taleem-workspace/actions/freezeDeck.js';
import { uploadAudio } from '../../../src/lib/server/taleem-workspace/actions/uploadAudio.js';
import { selectAudio } from '../../../src/lib/server/taleem-workspace/actions/selectAudio.js';
import { saveTimings } from '../../../src/lib/server/taleem-workspace/actions/saveTimings.js';
import { submitForPublish } from '../../../src/lib/server/taleem-workspace/actions/submitForPublish.js';
import { publish } from '../../../src/lib/server/taleem-workspace/actions/publish.js';
import { rejectPublish } from '../../../src/lib/server/taleem-workspace/actions/rejectPublish.js';
import { Improve } from '../../../src/lib/server/taleem-workspace/actions/Improve.js';
import { unpublish } from '../../../src/lib/server/taleem-workspace/actions/unpublish.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-publication-${randomUUID()}`;
const actorIds = [];
let courseId, groupId, authorId, expertId, audioRoot;

const audioBytes = Buffer.from(
  'T2dnUwACAAAAAAAAAACu0G+eAAAAAC015QsBE09wdXNIZWFkAQE4AYC7AAAAAABPZ2dTAAAAAAAAAAAAAK7Qb54BAAAA3mJxVQE9T3B1c1RhZ3MMAAAATGF2ZjYxLjcuMTAzAQAAAB0AAABlbmNvZGVyPUxhdmM2MS4xOS4xMDEgbGlib3B1c09nZ1MABLi8AAAAAAAArtBvngIAAADsqFJdEQ8ODg4ODg4ODg4ODg4ODg4OGAL5jsjhz5S+lx76gm6wGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENI=',
  'base64'
);

const body = {
  version: 'deck-v3', name: 'Publication Test', theme: 'blue', audio: null,
  slides: [{
    type: 'titleAndText', start: 0, end: 10,
    data: [
      { name: 'title', content: 'Algebra', showAt: 0 },
      { name: 'text', content: 'Introduction', showAt: 3 }
    ]
  }]
};

const timings = {
  version: 'presentation-v1',
  slides: [{
    type: 'titleAndText', start: 0, end: 1,
    data: [
      { name: 'title', showAt: 0 },
      { name: 'text', showAt: 0.2 }
    ]
  }]
};

beforeAll(async () => {
  audioRoot = await mkdtemp(join(tmpdir(), 'taleem-publication-'));

  const course = await createCourse(prisma, { slug: prefix, title: 'Test Mathematics' });
  courseId = course.id;

  const group = await createGroup(prisma, { courseId, slug: 'algebra', title: 'Algebra' });
  groupId = group.id;

  for (const name of ['author', 'expert']) {
    const actor = await prisma.admin.create({
      data: { email: `${prefix}-${name}@example.test`, password: 'test-only', accountType: 'TEACHER' }
    });
    actorIds.push(actor.id);
  }

  [authorId, expertId] = actorIds;
});

async function createPublicationCandidate(suffix) {
  const slug = `${prefix}-${suffix}`;
  const deck = await createDeck(prisma, { courseId, groupId, slug, title: suffix });
  const versionId = deck.activeVersionId;

  await editDeck(prisma, { courseId, versionId, authorId, body });
  await submitDeck(prisma, { courseId, versionId, submittedById: authorId });
  await expertReview(prisma, { courseId, versionId, expertReviewedById: expertId, expertDecision: 'PASS' });
  await freezeDeck(prisma, { courseId, versionId, productionReviewedById: expertId });

  const audio = await uploadAudio(prisma, {
    courseId, versionId, createdById: authorId, audioBytes
  }, audioRoot);

  await selectAudio(prisma, { courseId, versionId, audioId: audio.id }, audioRoot);
  await saveTimings(prisma, { courseId, versionId, audioId: audio.id, timings });
  await submitForPublish(prisma, { courseId, versionId, publishSubmittedById: authorId }, audioRoot);

  return { slug, versionId, audio };
}

it('publishes, improves, republishes and withdraws without destroying history', async () => {
  const { slug, versionId, audio } = await createPublicationCandidate('complete');

  const first = await publish(prisma, { courseId, versionId, publishedById: expertId }, audioRoot);

  expect(first.publishedVersion.status).toBe('PUBLISHED');
  expect(first.publication.deckVersionId).toBe(versionId);

  const firstBody = JSON.parse(first.publication.body);

  expect(firstBody.audio).toBe(audio.fileName);
  expect(firstBody.slides[0].end).toBe(1);
  expect(firstBody.slides[0].data[1].showAt).toBe(0.2);

  const library = await prisma.deckLibrary.findUnique({ where: { slug } });
  expect(library.activeVersionId).toBeNull();

  const improved = await Improve(prisma, {
    courseId, librarySlug: slug, improvementType: 'TIMINGS'
  });

  expect(improved.number).toBe(2);
  expect(improved.status).toBe('RECORDING');
  expect(improved.audioId).toBe(audio.id);
  expect(improved.expertDecision).toBe('PASS');

  await expect(Improve(prisma, { courseId, librarySlug: slug })).rejects.toThrow();

  const unchanged = await prisma.publicLibrary.findUnique({ where: { librarySlug: slug } });
  expect(unchanged.body).toBe(first.publication.body);

  const revisedTimings = structuredClone(timings);
  revisedTimings.slides[0].data[1].showAt = 0.4;

  await saveTimings(prisma, {
    courseId, versionId: improved.id, audioId: audio.id, timings: revisedTimings
  });

  await submitForPublish(prisma, {
    courseId, versionId: improved.id, publishSubmittedById: authorId
  }, audioRoot);

  const second = await publish(prisma, {
    courseId, versionId: improved.id, publishedById: expertId
  }, audioRoot);

  expect(second.publication.deckVersionId).toBe(improved.id);
  expect(JSON.parse(second.publication.body).slides[0].data[1].showAt).toBe(0.4);

  const original = await prisma.deckVersion.findUnique({ where: { id: versionId } });
  expect(original.status).toBe('PUBLISHED');
  expect(original.body).toBe(first.publishedVersion.body);
  expect(original.timings).toBe(first.publishedVersion.timings);

  const withdrawn = await unpublish(prisma, {
    courseId, librarySlug: slug, withdrawnById: expertId
  });

  expect(withdrawn.withdrawnAt).not.toBeNull();

  const history = await prisma.deckVersion.findMany({ where: { librarySlug: slug } });
  expect(history).toHaveLength(2);
  expect(history.every(v => v.status === 'PUBLISHED')).toBe(true);
});

it.each(['DECK', 'AUDIO', 'TIMINGS'])('handles publication rejection: %s', async reason => {
  const { slug, versionId, audio } = await createPublicationCandidate(reason.toLowerCase());

  const result = await rejectPublish(prisma, {
    courseId, versionId,
    publishRejectedById: expertId,
    publishRejectReason: reason,
    publishOpinion: `Correct ${reason.toLowerCase()}`
  });

  expect(result.rejectedVersion.status).toBe('CLOSED');
  expect(result.rejectedVersion.publishRejectReason).toBe(reason);

  const next = result.activeVersion;

  expect(next.number).toBe(2);
  expect(next.body).toBe(result.rejectedVersion.body);

  if (reason === 'DECK') {
    expect(next.status).toBe('EDITING');
    expect(next.expertDecision).toBeNull();
    expect(next.frozenAt).toBeNull();
    expect(next.audioId).toBeNull();
  } else {
    expect(next.status).toBe('RECORDING');
    expect(next.expertDecision).toBe('PASS');
    expect(next.frozenAt).not.toBeNull();
    expect(next.audioId).toBe(reason === 'TIMINGS' ? audio.id : null);
    expect(next.timings).toBe(reason === 'TIMINGS' ? result.rejectedVersion.timings : null);
  }

  const library = await prisma.deckLibrary.findUnique({ where: { slug } });
  expect(library.activeVersionId).toBe(next.id);
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      if (groupId) {
        const decks = await tx.deckLibrary.findMany({ where: { groupId }, select: { slug: true } });
        const slugs = decks.map(deck => deck.slug);

        await tx.publicLibrary.deleteMany({ where: { librarySlug: { in: slugs } } });
        await tx.deckLibrary.updateMany({
          where: { slug: { in: slugs } }, data: { activeVersionId: null }
        });

        await tx.deckVersion.deleteMany({ where: { librarySlug: { in: slugs } } });
        await tx.audio.deleteMany({ where: { originLibrarySlug: { in: slugs } } });
        await tx.deckLibrary.deleteMany({ where: { slug: { in: slugs } } });
        await tx.group.delete({ where: { id: groupId } });
      }

      if (courseId) await tx.course.delete({ where: { id: courseId } });
      await tx.admin.deleteMany({ where: { id: { in: actorIds } } });
    });
  } finally {
    await prisma.$disconnect();
    if (audioRoot) await rm(audioRoot, { recursive: true, force: true });
  }
});