// scripts/workspace-tests/create-course.js

import { PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { createCourse } from '../../src/lib/server/taleem-workspace/actions/index.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

try {
  const course = await createCourse(prisma, {
    slug: 'math9',
    title: 'Class 9 Mathematics'
  });
  console.table([course]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}