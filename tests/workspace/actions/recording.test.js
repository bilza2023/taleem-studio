import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve, join } from 'node:path';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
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

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-recording-${randomUUID()}`;
let courseId, groupId, authorId, expertId, audioRoot;
const actorIds = [];

// Actual one-second silent Ogg Opus recording.
const audioBytes = Buffer.from(
  'T2dnUwACAAAAAAAAAACu0G+eAAAAAC015QsBE09wdXNIZWFkAQE4AYC7AAAAAABPZ2dTAAAAAAAAAAAAAK7Qb54BAAAA3mJxVQE9T3B1c1RhZ3MMAAAATGF2ZjYxLjcuMTAzAQAAAB0AAABlbmNvZGVyPUxhdmM2MS4xOS4xMDEgbGlib3B1c09nZ1MABLi8AAAAAAAArtBvngIAAADsqFJdEQ8ODg4ODg4ODg4ODg4ODg4OGAL5jsjhz5S+lx76gm6wGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENIYAissw4zYC9cFtr0Q0hgCKyzDjNgL1wW2vRDSGAIrLMOM2AvXBba9ENI=',
  'base64'
);

const body = {
  version: 'deck-v3', name: 'Recording Test', theme: 'blue', audio: null,
  slides: [{
    type: 'titleAndText', start: 0, end: 1,
    data: [
      { name: 'title', content: 'Algebra', showAt: 0 },
      { name: 'text', content: 'Introduction', showAt: 0.2 }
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
  audioRoot = await mkdtemp(join(tmpdir(), 'taleem-recording-'));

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

async function createFrozenDeck(suffix) {
  const slug = `${prefix}-${suffix}`;
  const deck = await createDeck(prisma, { courseId, groupId, slug, title: suffix });
  const versionId = deck.activeVersionId;

  await editDeck(prisma, { courseId, versionId, authorId, body });
  await submitDeck(prisma, { courseId, versionId, submittedById: authorId });
  await expertReview(prisma, { courseId, versionId, expertReviewedById: expertId, expertDecision: 'PASS' });
  await freezeDeck(prisma, { courseId, versionId, productionReviewedById: expertId });

  return { slug, versionId };
}

async function upload(versionId) {
  return uploadAudio(prisma, {
    courseId, versionId, createdById: authorId, audioBytes
  }, audioRoot);
}

it('uploads independent recordings without overwriting files', async () => {
  const { slug, versionId } = await createFrozenDeck('upload');

  const first = await upload(versionId);
  const second = await upload(versionId);

  expect(first.fileName).toBe(`${prefix}/algebra/${slug}_v001.opus`);
  expect(second.fileName).toBe(`${prefix}/algebra/${slug}_v002.opus`);

  expect(await readFile(join(audioRoot, first.fileName))).toEqual(audioBytes);
  expect(await readFile(join(audioRoot, second.fileName))).toEqual(audioBytes);

  const version = await prisma.deckVersion.findUnique({ where: { id: versionId } });
  expect(version.audioId).toBeNull();
});

it('selects audio, saves timings and clears timing when audio changes', async () => {
  const { versionId } = await createFrozenDeck('timings');

  const first = await upload(versionId);
  const second = await upload(versionId);

  await selectAudio(prisma, { courseId, versionId, audioId: first.id }, audioRoot);

  const saved = await saveTimings(prisma, { courseId, versionId, audioId: first.id, timings });
  expect(JSON.parse(saved.timings)).toEqual(timings);

  const same = await selectAudio(prisma, { courseId, versionId, audioId: first.id }, audioRoot);
  expect(same.timings).toBe(saved.timings);

  const changed = await selectAudio(prisma, { courseId, versionId, audioId: second.id }, audioRoot);
  expect(changed.audioId).toBe(second.id);
  expect(changed.timings).toBeNull();

  await expect(saveTimings(prisma, { courseId, versionId, audioId: first.id, timings }))
    .rejects.toThrow('Selected audio has changed');
});

it('requires complete timings before submission for publication', async () => {
  const { versionId } = await createFrozenDeck('submit');

  const audio = await upload(versionId);
  await selectAudio(prisma, { courseId, versionId, audioId: audio.id }, audioRoot);

  const submit = () => submitForPublish(prisma, {
    courseId, versionId, publishSubmittedById: authorId
  }, audioRoot);

  await expect(submit()).rejects.toThrow();

  const partial = structuredClone(timings);
  partial.slides[0].data[1].showAt = null;

  await saveTimings(prisma, { courseId, versionId, audioId: audio.id, timings: partial });
  await expect(submit()).rejects.toThrow();

  await saveTimings(prisma, { courseId, versionId, audioId: audio.id, timings });

  const submitted = await submit();

  expect(submitted.status).toBe('PUBLISH_REVIEW');
  expect(submitted.publishSubmittedAt).not.toBeNull();

  await expect(saveTimings(prisma, { courseId, versionId, audioId: audio.id, timings }))
    .rejects.toThrow();

  await expect(upload(versionId)).rejects.toThrow();
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      if (groupId) {
        const decks = await tx.deckLibrary.findMany({ where: { groupId }, select: { slug: true } });
        const slugs = decks.map(deck => deck.slug);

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