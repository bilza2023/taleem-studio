import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

import { authorizeAction, canPerform } from '../../src/lib/server/taleem-workspace/authorization.js';
import { createCourse, createGroup, createDeck, grantRole, revokeRole, editDeck } from '../../src/lib/server/taleem-workspace/actions/index.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-auth-${randomUUID()}`;
const courseIds = [], actorIds = [];

let courseA, courseB, teacher, superAccount, inactiveTeacher;
let groupId, deck;

beforeAll(async () => {
  courseA = await createCourse(prisma, { slug: `${prefix}-a`, title: 'Course A' });
  courseIds.push(courseA.id);

  courseB = await createCourse(prisma, { slug: `${prefix}-b`, title: 'Course B' });
  courseIds.push(courseB.id);

  async function createAccount(name, accountType, isActive = true) {
    const account = await prisma.admin.create({
      data: {
        email: `${prefix}-${name}@example.test`,
        password: 'test-only', accountType, isActive
      }
    });

    actorIds.push(account.id);
    return account;
  }

  teacher = await createAccount('teacher', 'TEACHER');
  superAccount = await createAccount('super', 'SUPER');
  inactiveTeacher = await createAccount('inactive', 'TEACHER', false);

  await grantRole(prisma, { teacherId: teacher.id, courseId: courseA.id, role: 'Editor' });
  await grantRole(prisma, { teacherId: teacher.id, courseId: courseA.id, role: 'Supervisor' });
  await grantRole(prisma, { teacherId: teacher.id, courseId: courseB.id, role: 'SubjectExpert' });

  const group = await createGroup(prisma, {
    courseId: courseB.id, slug: 'algebra', title: 'Algebra'
  });

  groupId = group.id;

  deck = await createDeck(prisma, {
    courseId: courseB.id, groupId, slug: `${prefix}-deck`, title: 'Test Deck'
  });
});

it('combines Roles while keeping permissions course-specific', async () => {
  expect(canPerform(['Editor', 'Supervisor'], 'editDeck')).toBe(true);
  expect(canPerform(['Editor', 'Supervisor'], 'freezeDeck')).toBe(true);
  expect(canPerform(['Editor'], 'publish')).toBe(false);
  expect(canPerform(['UnknownRole'], 'editDeck')).toBe(false);
  expect(canPerform(['Editor'], 'unknownAction')).toBe(false);

  await expect(authorizeAction(prisma, teacher, 'editDeck', {
    courseId: courseA.id
  })).resolves.toBeDefined();

  await expect(authorizeAction(prisma, teacher, 'freezeDeck', {
    courseId: courseA.id
  })).resolves.toBeDefined();

  await expect(authorizeAction(prisma, teacher, 'expertReview', {
    courseId: courseB.id
  })).resolves.toBeDefined();

  await expect(authorizeAction(prisma, teacher, 'editDeck', {
    courseId: courseB.id
  })).rejects.toThrow('Permission denied');
});

it('requires authorization in both courses for copy and move', async () => {
  await grantRole(prisma, {
    teacherId: teacher.id, courseId: courseA.id, role: 'SyllabusManager'
  });

  const data = { sourceCourseId: courseA.id, targetCourseId: courseB.id };

  await expect(authorizeAction(prisma, teacher, 'copyDeck', data)).rejects.toThrow();
  await expect(authorizeAction(prisma, teacher, 'moveDeck', data)).rejects.toThrow();

  await grantRole(prisma, {
    teacherId: teacher.id, courseId: courseB.id, role: 'SyllabusManager'
  });

  await expect(authorizeAction(prisma, teacher, 'copyDeck', data)).resolves.toBeDefined();
  await expect(authorizeAction(prisma, teacher, 'moveDeck', data)).resolves.toBeDefined();
});

it('prevents actor spoofing and access through an incorrect courseId', async () => {
  const authorized = await authorizeAction(prisma, teacher, 'editDeck', {
    courseId: courseA.id,
    versionId: deck.activeVersionId,
    authorId: superAccount.id,
    body: { slides: [] }
  });

  expect(authorized.data.authorId).toBe(teacher.id);

  // Permission in Course A does not allow editing a Course B resource.
  await expect(editDeck(prisma, authorized.data)).rejects.toThrow();

  const unchanged = await prisma.deckVersion.findUnique({
    where: { id: deck.activeVersionId }
  });

  expect(unchanged.body).toBeNull();
  expect(unchanged.authorId).toBeNull();
});

it('enforces Super-only Actions and rejects invalid accounts', async () => {
  await expect(authorizeAction(prisma, superAccount, 'createCourse', {}))
    .resolves.toBeDefined();

  await expect(authorizeAction(prisma, superAccount, 'publish', {
    courseId: courseA.id
  })).resolves.toBeDefined();

  await expect(authorizeAction(prisma, teacher, 'createCourse', {}))
    .rejects.toThrow('Super access required');

  await expect(authorizeAction(prisma, superAccount, 'unknownAction', {}))
    .rejects.toThrow('Unknown Action');

  await expect(authorizeAction(prisma, inactiveTeacher, 'editDeck', {
    courseId: courseA.id
  })).rejects.toThrow('Access denied');

  await expect(authorizeAction(prisma, {
    id: teacher.id, accountType: 'STUDENT'
  }, 'editDeck', { courseId: courseA.id })).rejects.toThrow('Access denied');
});

it('applies Role revocation immediately', async () => {
  const assignment = {
    teacherId: teacher.id, courseId: courseA.id, role: 'Improver'
  };

  await grantRole(prisma, assignment);

  await expect(authorizeAction(prisma, teacher, 'Improve', {
    courseId: courseA.id
  })).resolves.toBeDefined();

  await revokeRole(prisma, assignment);

  await expect(authorizeAction(prisma, teacher, 'Improve', {
    courseId: courseA.id
  })).rejects.toThrow('Permission denied');

  // Other Roles remain unaffected.
  await expect(authorizeAction(prisma, teacher, 'editDeck', {
    courseId: courseA.id
  })).resolves.toBeDefined();
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      if (deck) {
        await tx.deckLibrary.update({
          where: { slug: deck.slug }, data: { activeVersionId: null }
        });

        await tx.deckVersion.deleteMany({ where: { librarySlug: deck.slug } });
        await tx.deckLibrary.delete({ where: { slug: deck.slug } });
      }

      if (groupId) await tx.group.delete({ where: { id: groupId } });

      await tx.roleAssignment.deleteMany({ where: { courseId: { in: courseIds } } });
      await tx.course.deleteMany({ where: { id: { in: courseIds } } });
      await tx.admin.deleteMany({ where: { id: { in: actorIds } } });
    });
  } finally {
    await prisma.$disconnect();
  }
});