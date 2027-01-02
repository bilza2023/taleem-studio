import { beforeAll, afterAll, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';

vi.mock('../../src/lib/server/db.js', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const { resolve } = await import('node:path');

  const db = new PrismaClient({
    datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
  });

  return { db, default: db };
});

import { db } from '../../src/lib/server/db.js';
import { makeAdminToken, makeUserToken, hashPassword } from '../../src/lib/server/auth.js';
import { POST } from '../../src/lib/server/server.js';

const prefix = `server-${randomUUID()}`;

let superAdmin, teacher, student, superToken, teacherToken, studentToken;

async function call(module, method, data = {}, token, studentLogin = false) {
  const headers = { 'content-type': 'application/json' };

  if (token) headers[studentLogin ? 'x-user-token' : 'x-admin-token'] = token;

  const response = await POST({
    request: new Request('http://localhost/api/server', {
      method: 'POST', headers,
      body: JSON.stringify({ module, method, data })
    })
  });

  return { status: response.status, data: await response.json() };
}

beforeAll(async () => {
  const password = await hashPassword('test-password');

  superAdmin = await db.admin.create({
    data: { email: `${prefix}-super@test.com`, password, accountType: 'SUPER' }
  });

  teacher = await db.admin.create({
    data: { email: `${prefix}-teacher@test.com`, password, accountType: 'TEACHER' }
  });

  student = await db.user.create({
    data: { email: `${prefix}-student@test.com`, password }
  });

  superToken = makeAdminToken(superAdmin);
  teacherToken = makeAdminToken(teacher);
  studentToken = makeUserToken(student);
});

it('handles public requests and rejects unknown methods', async () => {
  expect(await call('public.workspace', 'ping')).toEqual({
    status: 200, data: { ok: true }
  });

  expect((await call('public.workspace', 'unknown')).status).toBe(404);
});

it('authenticates all three account types', async () => {
  const accounts = [
    ['super.account', superToken, superAdmin, false],
    ['teacher.account', teacherToken, teacher, false],
    ['student.account', studentToken, student, true]
  ];

  for (const [module, token, account, isStudent] of accounts) {
    const result = await call(module, 'getProfile', {}, token, isStudent);
    expect(result.status).toBe(200);
    expect(result.data.id).toBe(account.id);
    expect(result.data).not.toHaveProperty('password');
  }

  expect((await call('teacher.account', 'getProfile')).status).toBe(401);
  expect((await call('teacher.account', 'getProfile', {}, 'invalid-token')).status).toBe(401);
  expect((await call('super.account', 'getProfile', {}, teacherToken)).status).toBe(403);
});

it('executes Actions with course-scoped permissions', async () => {
  const result = await call('super.workspace', 'createCourse', {
    slug: prefix, title: 'API Test Course'
  }, superToken);

  expect(result.status).toBe(200);

  const course = await db.course.findUnique({ where: { slug: prefix } });
  expect(course.title).toBe('API Test Course');

  const groupData = { courseId: course.id, slug: 'chapter-1', title: 'Algebra' };

  expect((await call('teacher.workspace', 'createGroup', groupData)).status).toBe(401);
  expect((await call('teacher.workspace', 'createGroup', groupData, teacherToken)).status).toBe(403);

  const roleData = {
    teacherId: teacher.id, courseId: course.id, role: 'SyllabusManager'
  };

  expect((await call('super.workspace', 'grantRole', roleData, superToken)).status).toBe(200);

  const group = await call('teacher.workspace', 'createGroup', groupData, teacherToken);

  expect(group.status).toBe(200);
  expect(group.data.courseId).toBe(course.id);
  expect(await db.group.findUnique({
    where: { id: group.data.id }
  })).not.toBeNull();

  expect((await call('super.workspace', 'revokeRole', roleData, superToken)).status).toBe(200);

  expect((await call('teacher.workspace', 'createGroup', {
    ...groupData, slug: 'chapter-2'
  }, teacherToken)).status).toBe(403);
});

it('accepts multipart requests but requires authentication', async () => {
  const form = new FormData();

  form.set('module', 'teacher.workspace');
  form.set('method', 'uploadAudio');
  form.set('data', '{}');
  form.set('file', new Blob(['test audio']), 'test.opus');

  const response = await POST({
    request: new Request('http://localhost/api/server', {
      method: 'POST', body: form
    })
  });

  expect(response.status).toBe(401);
});

afterAll(async () => {
  try {
    await db.$transaction(async tx => {
      const course = await tx.course.findUnique({ where: { slug: prefix } });

      if (course) {
        await tx.roleAssignment.deleteMany({ where: { courseId: course.id } });
        await tx.group.deleteMany({ where: { courseId: course.id } });
        await tx.course.delete({ where: { id: course.id } });
      }

      await tx.admin.deleteMany({
        where: { email: { in: [`${prefix}-super@test.com`, `${prefix}-teacher@test.com`] } }
      });

      await tx.user.deleteMany({ where: { email: `${prefix}-student@test.com` } });
    });
  } finally {
    await db.$disconnect();
  }
});