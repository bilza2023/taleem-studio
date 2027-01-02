

import { afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createCourse } from '../../../src/lib/server/taleem-workspace/actions/createCourse.js';
import { createGroup } from '../../../src/lib/server/taleem-workspace/actions/createGroup.js';
import { createDeck } from '../../../src/lib/server/taleem-workspace/actions/createDeck.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const courseSlug = `test-${randomUUID()}`;
const deckSlug = `${courseSlug}-q1`;
let courseId, groupId;

it('creates Course -> Group -> Deck -> Version 001', async () => {
  const course = await createCourse(prisma, { slug: courseSlug, title: 'Test Mathematics' });
  courseId = course.id;
  expect(course.isActive).toBe(true);

  const group = await createGroup(prisma, { courseId, slug: 'chapter-1', title: 'Algebra' });
  groupId = group.id;
  expect(group.courseId).toBe(courseId);
  expect(group.sortOrder).toBe(0);

  const deck = await createDeck(prisma, { courseId, groupId, slug: deckSlug, title: 'Question 1' });
  expect(deck.groupId).toBe(groupId);
  expect(deck.sortOrder).toBe(0);
  expect(deck.activeVersion).toMatchObject({
    librarySlug: deckSlug, number: 1, status: 'EDITING', body: null
  });
  expect(deck.activeVersionId).toBe(deck.activeVersion.id);

  const versions = await prisma.deckVersion.findMany({ where: { librarySlug: deckSlug } });
  expect(versions).toHaveLength(1);
  expect(versions[0].id).toBe(deck.activeVersionId);
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      if (groupId) {
        await tx.deckLibrary.updateMany({ where: { slug: deckSlug, groupId }, data: { activeVersionId: null } });
        await tx.deckVersion.deleteMany({ where: { librarySlug: deckSlug, library: { groupId } } });
        await tx.deckLibrary.deleteMany({ where: { slug: deckSlug, groupId } });
        await tx.group.deleteMany({ where: { id: groupId, courseId } });
      }
      if (courseId) await tx.course.deleteMany({ where: { id: courseId, slug: courseSlug } });
    });
  } finally {
    await prisma.$disconnect();
  }
});