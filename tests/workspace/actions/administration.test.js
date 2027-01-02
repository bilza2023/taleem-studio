import { beforeAll, afterAll, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

import { createCourse } from '../../../src/lib/server/taleem-workspace/actions/createCourse.js';
import { updateCourse } from '../../../src/lib/server/taleem-workspace/actions/updateCourse.js';
import { activateCourse } from '../../../src/lib/server/taleem-workspace/actions/activateCourse.js';
import { deactivateCourse } from '../../../src/lib/server/taleem-workspace/actions/deactivateCourse.js';
import { deleteCourse } from '../../../src/lib/server/taleem-workspace/actions/deleteCourse.js';
import { createGroup } from '../../../src/lib/server/taleem-workspace/actions/createGroup.js';
import { grantRole } from '../../../src/lib/server/taleem-workspace/actions/grantRole.js';
import { revokeRole } from '../../../src/lib/server/taleem-workspace/actions/revokeRole.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-administration-${randomUUID()}`;
const courseIds = [], actorIds = [];
let courseA, courseB, teacherId, superId;

beforeAll(async () => {
  courseA = await createCourse(prisma, { slug: `${prefix}-a`, title: 'Course A' });
  courseIds.push(courseA.id);

  courseB = await createCourse(prisma, { slug: `${prefix}-b`, title: 'Course B' });
  courseIds.push(courseB.id);

  const teacher = await prisma.admin.create({
    data: {
      email: `${prefix}-teacher@example.test`,
      password: 'test-only', accountType: 'TEACHER'
    }
  });

  teacherId = teacher.id;
  actorIds.push(teacherId);

  const superAccount = await prisma.admin.create({
    data: {
      email: `${prefix}-super@example.test`,
      password: 'test-only', accountType: 'SUPER'
    }
  });

  superId = superAccount.id;
  actorIds.push(superId);
});

it('updates, activates, deactivates and deletes eligible courses', async () => {
  const course = await createCourse(prisma, {
    slug: `${prefix}-temporary`, title: 'Temporary'
  });

  courseIds.push(course.id);

  const updated = await updateCourse(prisma, {
    courseId: course.id, title: 'Updated Course'
  });

  expect(updated.title).toBe('Updated Course');

  const inactive = await deactivateCourse(prisma, { courseId: course.id });
  expect(inactive.isActive).toBe(false);

  const active = await activateCourse(prisma, { courseId: course.id });
  expect(active.isActive).toBe(true);

  await deleteCourse(prisma, { courseId: course.id });

  expect(await prisma.course.findUnique({ where: { id: course.id } })).toBeNull();

  await createGroup(prisma, {
    courseId: courseA.id, slug: 'chapter-1', title: 'Chapter 1'
  });

  await expect(deleteCourse(prisma, { courseId: courseA.id })).rejects.toThrow();
});

it('grants multiple Roles per course and revokes them independently', async () => {
  await grantRole(prisma, { teacherId, courseId: courseA.id, role: 'Editor' });
  await grantRole(prisma, { teacherId, courseId: courseA.id, role: 'Supervisor' });
  await grantRole(prisma, { teacherId, courseId: courseB.id, role: 'SubjectExpert' });

  // Duplicate grants must not create additional records.
  await grantRole(prisma, { teacherId, courseId: courseA.id, role: 'Editor' });

  const assignments = await prisma.roleAssignment.findMany({ where: { teacherId } });
  expect(assignments).toHaveLength(3);

  expect(assignments).toEqual(expect.arrayContaining([
    expect.objectContaining({ courseId: courseA.id, role: 'Editor' }),
    expect.objectContaining({ courseId: courseA.id, role: 'Supervisor' }),
    expect.objectContaining({ courseId: courseB.id, role: 'SubjectExpert' })
  ]));

  await expect(grantRole(prisma, {
    teacherId, courseId: courseA.id, role: 'NonexistentRole'
  })).rejects.toThrow();

  await expect(grantRole(prisma, {
    teacherId: superId, courseId: courseA.id, role: 'Editor'
  })).rejects.toThrow();

  await expect(deleteCourse(prisma, { courseId: courseB.id })).rejects.toThrow();

  await revokeRole(prisma, { teacherId, courseId: courseA.id, role: 'Editor' });

  const remaining = await prisma.roleAssignment.findMany({ where: { teacherId } });

  expect(remaining).toHaveLength(2);
  expect(remaining).toEqual(expect.arrayContaining([
    expect.objectContaining({ courseId: courseA.id, role: 'Supervisor' }),
    expect.objectContaining({ courseId: courseB.id, role: 'SubjectExpert' })
  ]));
});

afterAll(async () => {
  try {
    await prisma.$transaction(async tx => {
      await tx.roleAssignment.deleteMany({ where: { courseId: { in: courseIds } } });
      await tx.group.deleteMany({ where: { courseId: { in: courseIds } } });
      await tx.course.deleteMany({ where: { id: { in: courseIds } } });
      await tx.admin.deleteMany({ where: { id: { in: actorIds } } });
    });
  } finally {
    await prisma.$disconnect();
  }
});