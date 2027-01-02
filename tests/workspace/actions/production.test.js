import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

import { createCourse } from '../../../src/lib/server/taleem-workspace/actions/createCourse.js';
import { createGroup } from '../../../src/lib/server/taleem-workspace/actions/createGroup.js';
import { createDeck } from '../../../src/lib/server/taleem-workspace/actions/createDeck.js';
import { editDeck } from '../../../src/lib/server/taleem-workspace/actions/editDeck.js';
import { submitDeck } from '../../../src/lib/server/taleem-workspace/actions/submitDeck.js';
import { expertReview } from '../../../src/lib/server/taleem-workspace/actions/expertReview.js';
import { freezeDeck } from '../../../src/lib/server/taleem-workspace/actions/freezeDeck.js';
import { rejectFreeze } from '../../../src/lib/server/taleem-workspace/actions/rejectFreeze.js';
import { unfreezeDeck } from '../../../src/lib/server/taleem-workspace/actions/unfreezeDeck.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-production-${randomUUID()}`;
const actorIds = [];
let courseId, groupId, authorId, expertId, supervisorId;

const body = {
  version: 'deck-v3', name: 'Algebra', theme: 'blue', audio: null,
  slides: [{
    type: 'titleAndText', start: 0, end: 10,
    data: [
      { name: 'title', content: 'Algebra', showAt: 0 },
      { name: 'text', content: 'Introduction to algebra', showAt: 1 }
    ]
  }]
};

beforeAll(async () => {
  const course = await createCourse(prisma, { slug: prefix, title: 'Test Mathematics' });
  courseId = course.id;

  const group = await createGroup(prisma, { courseId, slug: 'algebra', title: 'Algebra' });
  groupId = group.id;

  async function createActor(name) {
    const actor = await prisma.admin.create({
      data: { email: `${prefix}-${name}@example.test`, password: 'test-only', accountType: 'TEACHER' }
    });
    actorIds.push(actor.id);
    return actor.id;
  }

  authorId = await createActor('author');
  expertId = await createActor('expert');
  supervisorId = await createActor('supervisor');
});

async function createSubmittedDeck(suffix) {
  const slug = `${prefix}-${suffix}`;

  const deck = await createDeck(prisma, { courseId, groupId, slug, title: suffix });
  const versionId = deck.activeVersionId;

  const edited = await editDeck(prisma, { courseId, versionId, authorId, body });

  expect(edited.authorId).toBe(authorId);
  expect(JSON.parse(edited.body)).toEqual(body);

  const submitted = await submitDeck(prisma, {
    courseId, versionId, submittedById: authorId
  });

  expect(submitted.status).toBe('EXPERT_REVIEW');
  expect(submitted.submittedAt).not.toBeNull();

  return { slug, versionId };
}

it('completes Expert Pass → Freeze → Unfreeze', async () => {
  const { slug, versionId } = await createSubmittedDeck('pass');

  // Submitted decks cannot be edited.
  await expect(editDeck(prisma, { courseId, versionId, authorId, body }))
    .rejects.toThrow();

  // Authors cannot review their own work.
  await expect(expertReview(prisma, {
    courseId, versionId, expertReviewedById: authorId, expertDecision: 'PASS'
  })).rejects.toThrow();

  const reviewed = await expertReview(prisma, {
    courseId, versionId, expertReviewedById: expertId, expertDecision: 'PASS'
  });

  expect(reviewed.activeVersion.status).toBe('FREEZE_REVIEW');

  const frozen = await freezeDeck(prisma, {
    courseId, versionId, productionReviewedById: supervisorId
  });

  expect(frozen.status).toBe('RECORDING');
  expect(frozen.frozenAt).not.toBeNull();
  expect(frozen.id).toBe(versionId);

  const result = await unfreezeDeck(prisma, {
    courseId, versionId, unfrozenById: supervisorId
  });

  expect(result.closedVersion.status).toBe('CLOSED');
  expect(result.closedVersion.frozenAt).not.toBeNull();

  expect(result.activeVersion).toMatchObject({
    number: 2, status: 'EDITING', expertDecision: null,
    frozenAt: null, audioId: null, timings: null
  });

  expect(result.activeVersion.body).toBe(frozen.body);

  const library = await prisma.deckLibrary.findUnique({ where: { slug } });
  expect(library.activeVersionId).toBe(result.activeVersion.id);
});

it('Expert Fail preserves history and creates a successor', async () => {
  const { versionId } = await createSubmittedDeck('expert-fail');

  await expect(expertReview(prisma, {
    courseId, versionId, expertReviewedById: expertId, expertDecision: 'FAIL'
  })).rejects.toThrow('Rejection reason is required');

  const result = await expertReview(prisma, {
    courseId, versionId, expertReviewedById: expertId,
    expertDecision: 'FAIL', expertOpinion: 'Correct the explanation'
  });

  expect(result.reviewedVersion).toMatchObject({
    status: 'CLOSED', expertDecision: 'FAIL', expertReviewedById: expertId
  });

  expect(result.activeVersion).toMatchObject({
    number: 2, status: 'EDITING', expertDecision: null, authorId
  });

  expect(result.activeVersion.body).toBe(result.reviewedVersion.body);
});

it('Freeze rejection preserves academic review and creates a successor', async () => {
  const { versionId } = await createSubmittedDeck('freeze-reject');

  await expertReview(prisma, {
    courseId, versionId, expertReviewedById: expertId, expertDecision: 'PASS'
  });

  const result = await rejectFreeze(prisma, {
    courseId, versionId,
    productionReviewedById: supervisorId,
    productionOpinion: 'Improve presentation layout'
  });

  expect(result.rejectedVersion).toMatchObject({
    status: 'CLOSED', expertDecision: 'PASS',
    productionReviewedById: supervisorId
  });

  expect(result.rejectedVersion.productionRejectedAt).not.toBeNull();

  expect(result.activeVersion).toMatchObject({
    number: 2, status: 'EDITING', expertDecision: null, frozenAt: null
  });

  expect(result.activeVersion.body).toBe(result.rejectedVersion.body);
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      if (groupId) {
        const decks = await tx.deckLibrary.findMany({
          where: { groupId }, select: { slug: true }
        });

        const slugs = decks.map(deck => deck.slug);

        await tx.deckLibrary.updateMany({
          where: { slug: { in: slugs } }, data: { activeVersionId: null }
        });

        await tx.deckVersion.deleteMany({ where: { librarySlug: { in: slugs } } });
        await tx.deckLibrary.deleteMany({ where: { slug: { in: slugs } } });
        await tx.group.delete({ where: { id: groupId } });
      }

      if (courseId) await tx.course.delete({ where: { id: courseId } });
      await tx.admin.deleteMany({ where: { id: { in: actorIds } } });
    });
  } finally {
    await prisma.$disconnect();
  }
});