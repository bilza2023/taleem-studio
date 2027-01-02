import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

import { createCourse } from '../../../src/lib/server/taleem-workspace/actions/createCourse.js';
import { createGroup } from '../../../src/lib/server/taleem-workspace/actions/createGroup.js';
import { updateGroup } from '../../../src/lib/server/taleem-workspace/actions/updateGroup.js';
import { reorderGroups } from '../../../src/lib/server/taleem-workspace/actions/reorderGroups.js';
import { deleteGroup } from '../../../src/lib/server/taleem-workspace/actions/deleteGroup.js';
import { createDeck } from '../../../src/lib/server/taleem-workspace/actions/createDeck.js';
import { updateDeck } from '../../../src/lib/server/taleem-workspace/actions/updateDeck.js';
import { editDeck } from '../../../src/lib/server/taleem-workspace/actions/editDeck.js';
import { copyDeck } from '../../../src/lib/server/taleem-workspace/actions/copyDeck.js';
import { moveDeck } from '../../../src/lib/server/taleem-workspace/actions/moveDeck.js';
import { reorderDecks } from '../../../src/lib/server/taleem-workspace/actions/reorderDecks.js';
import { deleteDeck } from '../../../src/lib/server/taleem-workspace/actions/deleteDeck.js';
import { submitDeck } from '../../../src/lib/server/taleem-workspace/actions/submitDeck.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-syllabus-${randomUUID()}`;
const courseIds = [];
let sourceCourseId, targetCourseId, groupA, groupB, targetGroup, authorId;

const body = {
  version: 'deck-v3', name: 'Algebra', theme: 'blue', audio: null,
  slides: [{
    type: 'titleAndText', start: 0, end: 10,
    data: [
      { name: 'title', content: 'Algebra', showAt: 0 },
      { name: 'text', content: 'Introduction', showAt: 1 }
    ]
  }]
};

beforeAll(async () => {
  const source = await createCourse(prisma, { slug: `${prefix}-source`, title: 'Source Course' });
  sourceCourseId = source.id;
  courseIds.push(source.id);

  const target = await createCourse(prisma, { slug: `${prefix}-target`, title: 'Target Course' });
  targetCourseId = target.id;
  courseIds.push(target.id);

  groupA = await createGroup(prisma, { courseId: sourceCourseId, slug: 'chapter-1', title: 'Chapter 1' });
  groupB = await createGroup(prisma, { courseId: sourceCourseId, slug: 'chapter-2', title: 'Chapter 2' });
  targetGroup = await createGroup(prisma, { courseId: targetCourseId, slug: 'chapter-1', title: 'Target' });

  const author = await prisma.admin.create({
    data: { email: `${prefix}@example.test`, password: 'test-only', accountType: 'TEACHER' }
  });

  authorId = author.id;
});

it('updates, reorders and deletes eligible groups', async () => {
  const updated = await updateGroup(prisma, {
    courseId: sourceCourseId, groupId: groupA.id, title: 'Algebra'
  });

  expect(updated.title).toBe('Algebra');

  await expect(updateGroup(prisma, {
    courseId: targetCourseId, groupId: groupA.id, title: 'Wrong course'
  })).rejects.toThrow();

  const ordered = await reorderGroups(prisma, {
    courseId: sourceCourseId, groupIds: [groupB.id, groupA.id]
  });

  expect(ordered.map(group => group.id)).toEqual([groupB.id, groupA.id]);

  await expect(reorderGroups(prisma, {
    courseId: sourceCourseId, groupIds: [groupA.id]
  })).rejects.toThrow();

  const disposable = await createGroup(prisma, {
    courseId: sourceCourseId, slug: 'temporary', title: 'Temporary'
  });

  await deleteGroup(prisma, { courseId: sourceCourseId, groupId: disposable.id });

  expect(await prisma.group.findUnique({ where: { id: disposable.id } })).toBeNull();
});

it('updates, copies, moves, reorders and deletes draft decks', async () => {
  const source = await createDeck(prisma, {
    courseId: sourceCourseId, groupId: groupA.id,
    slug: `${prefix}-q1`, title: 'Question 1'
  });

  await editDeck(prisma, {
    courseId: sourceCourseId, versionId: source.activeVersionId, authorId, body
  });

  const updated = await updateDeck(prisma, {
    courseId: sourceCourseId, librarySlug: source.slug, title: 'Updated Question'
  });

  expect(updated.title).toBe('Updated Question');

  const copied = await copyDeck(prisma, {
    sourceCourseId, sourceVersionId: source.activeVersionId,
    targetCourseId, targetGroupId: targetGroup.id,
    slug: `${prefix}-copy`, title: 'Copied Question'
  });

  expect(copied.activeVersion).toMatchObject({
    number: 1, status: 'EDITING', authorId: null,
    expertDecision: null, audioId: null, timings: null
  });

  expect(JSON.parse(copied.activeVersion.body)).toEqual(body);

  await expect(deleteGroup(prisma, {
    courseId: targetCourseId, groupId: targetGroup.id
  })).rejects.toThrow('Group contains decks');

  const moved = await moveDeck(prisma, {
    sourceCourseId, targetCourseId,
    librarySlug: source.slug, targetGroupId: targetGroup.id
  });

  expect(moved.groupId).toBe(targetGroup.id);

  const ordered = await reorderDecks(prisma, {
    courseId: targetCourseId, groupId: targetGroup.id,
    deckSlugs: [moved.slug, copied.slug]
  });

  expect(ordered.map(deck => deck.slug)).toEqual([moved.slug, copied.slug]);

  await deleteDeck(prisma, { courseId: targetCourseId, librarySlug: copied.slug });
  await deleteDeck(prisma, { courseId: targetCourseId, librarySlug: moved.slug });

  expect(await prisma.deckLibrary.findUnique({ where: { slug: copied.slug } })).toBeNull();
  expect(await prisma.deckLibrary.findUnique({ where: { slug: moved.slug } })).toBeNull();
});

it('protects submitted decks from deletion and relocation', async () => {
  const deck = await createDeck(prisma, {
    courseId: sourceCourseId, groupId: groupA.id,
    slug: `${prefix}-locked`, title: 'Locked Question'
  });

  await editDeck(prisma, {
    courseId: sourceCourseId, versionId: deck.activeVersionId, authorId, body
  });

  await submitDeck(prisma, {
    courseId: sourceCourseId, versionId: deck.activeVersionId, submittedById: authorId
  });

  await expect(deleteDeck(prisma, {
    courseId: sourceCourseId, librarySlug: deck.slug
  })).rejects.toThrow();

  await expect(moveDeck(prisma, {
    sourceCourseId, targetCourseId, librarySlug: deck.slug, targetGroupId: targetGroup.id
  })).rejects.toThrow();

  const version = await prisma.deckVersion.findUnique({ where: { id: deck.activeVersionId } });
  expect(version.status).toBe('EXPERT_REVIEW');
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      const groups = await tx.group.findMany({
        where: { courseId: { in: courseIds } }, select: { id: true }
      });

      const groupIds = groups.map(group => group.id);

      const decks = await tx.deckLibrary.findMany({
        where: { groupId: { in: groupIds } }, select: { slug: true }
      });

      const slugs = decks.map(deck => deck.slug);

      await tx.deckLibrary.updateMany({
        where: { slug: { in: slugs } }, data: { activeVersionId: null }
      });

      await tx.deckVersion.deleteMany({ where: { librarySlug: { in: slugs } } });
      await tx.deckLibrary.deleteMany({ where: { slug: { in: slugs } } });
      await tx.group.deleteMany({ where: { id: { in: groupIds } } });
      await tx.course.deleteMany({ where: { id: { in: courseIds } } });

      if (authorId) await tx.admin.delete({ where: { id: authorId } });
    });
  } finally {
    await prisma.$disconnect();
  }
});