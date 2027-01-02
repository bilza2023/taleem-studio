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
import { deleteDeck } from '../../../src/lib/server/taleem-workspace/actions/deleteDeck.js';

import { uploadSvg } from '../../../src/lib/server/taleem-workspace/actions/uploadSvg.js';
import { updateSvg } from '../../../src/lib/server/taleem-workspace/actions/updateSvg.js';
import { deleteSvg } from '../../../src/lib/server/taleem-workspace/actions/deleteSvg.js';

import { uploadImage } from '../../../src/lib/server/taleem-workspace/actions/uploadImage.js';
import { updateImage } from '../../../src/lib/server/taleem-workspace/actions/updateImage.js';
import { deleteImage } from '../../../src/lib/server/taleem-workspace/actions/deleteImage.js';

const prisma = new PrismaClient({
  datasources: { db: { url: `file:${resolve('prisma/production-test-v2.db')}` } }
});

const prefix = `test-assets-${randomUUID()}`;
let courseId, groupId, authorId, imageRoot;

const svgBody = color =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
    <rect width="10" height="10" fill="${color}"/>
  </svg>`;

// Two real 1×1 PNG images.
const redImage = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64'
);

const blueImage = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC', 'base64'
);

beforeAll(async () => {
  imageRoot = await mkdtemp(join(tmpdir(), 'taleem-assets-'));

  const course = await createCourse(prisma, { slug: prefix, title: 'Asset Test' });
  courseId = course.id;

  const group = await createGroup(prisma, { courseId, slug: 'algebra', title: 'Algebra' });
  groupId = group.id;

  const author = await prisma.admin.create({
    data: { email: `${prefix}@example.test`, password: 'test-only', accountType: 'TEACHER' }
  });

  authorId = author.id;
});

async function createReferencingDeck(suffix, assetSlug) {
  const deck = await createDeck(prisma, {
    courseId, groupId, slug: `${prefix}-${suffix}`, title: suffix
  });

  await editDeck(prisma, {
    courseId, versionId: deck.activeVersionId, authorId,
    body: {
      version: 'deck-v3', name: suffix, theme: 'blue', audio: null,
      background: { backgroundImage: `/content/images/${assetSlug}` },
      slides: [{
        type: 'titleAndText', start: 0, end: 10,
        data: [
          { name: 'title', content: 'Algebra', showAt: 0 },
          { name: 'text', content: 'Introduction', showAt: 1 }
        ]
      }]
    }
  });

  return deck;
}

it('uploads, updates and deletes unused SVGs', async () => {
  const slug = `${prefix}-unused.svg`;

  const svg = await uploadSvg(prisma, { courseId, slug, body: svgBody('red') });
  expect(svg.slug).toBe(slug);

  await expect(uploadSvg(prisma, { courseId, slug, body: svgBody('red') })).rejects.toThrow();

  const updated = await updateSvg(prisma, {
    courseId, slug, body: svgBody('blue')
  });

  expect(updated.body).toContain('fill="blue"');

  await deleteSvg(prisma, { slug });

  expect(await prisma.svg.findUnique({ where: { slug } })).toBeNull();
});

it('permits SVG modification only within the current editable deck', async () => {
  const slug = `${prefix}-protected.svg`;

  await uploadSvg(prisma, { courseId, slug, body: svgBody('red') });

  const first = await createReferencingDeck('first', slug);

  await expect(updateSvg(prisma, {
    courseId, slug, body: svgBody('blue')
  })).rejects.toThrow();

  const updated = await updateSvg(prisma, {
    courseId, versionId: first.activeVersionId, slug, body: svgBody('blue')
  });

  expect(updated.body).toContain('fill="blue"');

  const second = await createReferencingDeck('second', slug);

  await expect(updateSvg(prisma, {
    courseId, versionId: first.activeVersionId, slug, body: svgBody('green')
  })).rejects.toThrow();

  await deleteDeck(prisma, { courseId, librarySlug: second.slug });

  await submitDeck(prisma, {
    courseId, versionId: first.activeVersionId, submittedById: authorId
  });

  await expect(updateSvg(prisma, {
    courseId, versionId: first.activeVersionId, slug, body: svgBody('green')
  })).rejects.toThrow();

  await expect(deleteSvg(prisma, { slug })).rejects.toThrow();
});

it('manages physical image files and protects referenced images', async () => {
  const slug = `${prefix}-image.png`;

  const image = await uploadImage(prisma, { slug, imageBytes: redImage }, imageRoot);

  expect(await readFile(join(imageRoot, image.fileName))).toEqual(redImage);

  await updateImage(prisma, { slug, imageBytes: blueImage }, imageRoot);

  expect(await readFile(join(imageRoot, image.fileName))).toEqual(blueImage);

  const deck = await createReferencingDeck('image-reference', slug);

  await expect(updateImage(prisma, { slug, imageBytes: redImage }, imageRoot)).rejects.toThrow();
  await expect(deleteImage(prisma, { slug }, imageRoot)).rejects.toThrow();

  await deleteDeck(prisma, { courseId, librarySlug: deck.slug });
  await deleteImage(prisma, { slug }, imageRoot);

  expect(await prisma.image.findUnique({ where: { slug } })).toBeNull();
  await expect(readFile(join(imageRoot, image.fileName))).rejects.toThrow();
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
        await tx.deckLibrary.deleteMany({ where: { slug: { in: slugs } } });
        await tx.group.delete({ where: { id: groupId } });
      }

      await tx.svg.deleteMany({ where: { slug: { startsWith: prefix } } });
      await tx.image.deleteMany({ where: { slug: { startsWith: prefix } } });

      if (courseId) await tx.course.delete({ where: { id: courseId } });
      if (authorId) await tx.admin.delete({ where: { id: authorId } });
    });
  } finally {
    await prisma.$disconnect();
    if (imageRoot) await rm(imageRoot, { recursive: true, force: true });
  }
});