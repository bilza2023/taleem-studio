import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { join, basename, dirname } from "node:path";
import { tmpdir } from "node:os";
import { readFile, writeFile, access, rm } from "node:fs/promises";

vi.mock("../../../src/lib/config.js", async importOriginal => {
  const original = await importOriginal();
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");

  const imageDir = await mkdtemp(join(tmpdir(), "taleem-supermedia-"));

  return {
    ...original,
    config: { ...original.config, imageDir }
  };
});

import db from "../../../src/lib/server/db.js";
import { config } from "../../../src/lib/config.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Media;
const PREFIX = `test-media-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

const safeDirectory = dirname(config.imageDir) === tmpdir() &&
  basename(config.imageDir).startsWith("taleem-supermedia-");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jQ0cAAAAASUVORK5CYII=",
  "base64"
);

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';

let sequence = 0;
let course, group;

function file(name = `${PREFIX}-${++sequence}.png`) {
  return {
    name,
    type: "image/png",
    async arrayBuffer() {
      return Uint8Array.from(PNG).buffer;
    }
  };
}

async function makeImage() {
  return API.uploadImage({
    file: file(),
    title: "Test Image"
  });
}

async function makeSVG() {
  return API.createSVG({
    slug: `${PREFIX}-${++sequence}.svg`,
    title: "Test SVG",
    body: SVG
  });
}

async function makeDeck(assetSlug) {
  return Super.Syllabus.createDeck({
    slug: `${PREFIX}-deck-${++sequence}`,
    title: "Test Deck",
    courseSlug: course.slug,
    groupSlug: group.slug,
    body: {
      deck: [{
        type: "imageSlide",
        data: [{ name: "image", content: assetSlug }]
      }]
    }
  });
}

beforeAll(async () => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
  if (!safeDirectory) throw new Error("Tests must use an isolated Image directory.");

  course = await Super.Syllabus.createCourse({
    slug: PREFIX,
    title: "Test Course"
  });

  group = await Super.Syllabus.createGroup({
    courseSlug: course.slug,
    slug: "test-group",
    title: "Test Group"
  });
});

afterAll(async () => {
  try {
    if (!testDatabase) return;

    await db.$transaction([
      db.audio.deleteMany({ where: { slug: filter } }),
      db.library.deleteMany({ where: { slug: filter } }),
      db.group.deleteMany({ where: { courseSlug: filter } }),
      db.course.deleteMany({ where: { slug: filter } }),
      db.image.deleteMany({ where: { slug: filter } }),
      db.svg.deleteMany({ where: { slug: filter } })
    ]);
  } finally {
    if (safeDirectory)
      await rm(config.imageDir, { recursive: true, force: true });
  }
});

describe("Super.Media — Images", () => {

  it("uploads an Image and creates its database record", async () => {
    const image = await makeImage();

    expect(image.title).toBe("Test Image");
    expect(await db.image.findUnique({
      where: { slug: image.slug }
    })).not.toBeNull();

    expect(await readFile(join(config.imageDir, image.slug))).toEqual(PNG);
  });

  it("registers an existing Image file", async () => {
    const slug = `${PREFIX}-${++sequence}.png`;

    await writeFile(join(config.imageDir, slug), PNG, { flag: "wx" });

    const image = await API.createImage({ slug, title: "Existing Image" });

    expect(image.slug).toBe(slug);
  });

  it("rejects registration without an existing file", async () => {
    await expect(API.createImage({
      slug: `${PREFIX}-missing.png`
    })).rejects.toMatchObject({ status: 404 });
  });

  it("rejects duplicate Image uploads", async () => {
    const input = { file: file() };

    await API.uploadImage(input);

    await expect(API.uploadImage(input))
      .rejects.toMatchObject({ status: 409 });
  });

  it("rejects unsupported Image types", async () => {
    await expect(API.uploadImage({
      file: { ...file(), type: "text/plain" }
    })).rejects.toMatchObject({ status: 400 });
  });

  it("retrieves an Image", async () => {
    const image = await makeImage();

    expect(await API.getImage(image.slug)).toEqual(image);
  });

  it("searches Images", async () => {
    const image = await makeImage();

    const result = await API.getImages({ search: image.slug });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].slug).toBe(image.slug);
  });

  it("updates Image metadata", async () => {
    const image = await makeImage();

    const updated = await API.updateImage(image.slug, {
      title: "Updated Image",
      tags: ["math"]
    });

    expect(updated.title).toBe("Updated Image");
    expect(updated.tags).toEqual(["math"]);
  });

  it("blocks deletion of an Image used by a Deck", async () => {
    const image = await makeImage();
    await makeDeck(image.slug);

    await expect(API.deleteImage(image.slug))
      .rejects.toMatchObject({ status: 409 });

    expect(await API.getImage(image.slug)).not.toBeNull();
    await expect(access(join(config.imageDir, image.slug))).resolves.toBeUndefined();
  });

  it("blocks deletion of a Course thumbnail", async () => {
    const image = await makeImage();

    await Super.Syllabus.updateCourse(course.slug, {
      thumbnail: image.slug
    });

    await expect(API.deleteImage(image.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("deletes an unused Image record and file", async () => {
    const image = await makeImage();

    expect(await API.deleteImage(image.slug)).toEqual({ deleted: true });

    await expect(API.getImage(image.slug))
      .rejects.toMatchObject({ status: 404 });

    await expect(access(join(config.imageDir, image.slug)))
      .rejects.toMatchObject({ code: "ENOENT" });
  });

});

describe("Super.Media — SVGs", () => {

  it("creates an SVG", async () => {
    const svg = await makeSVG();

    expect(svg.slug.endsWith(".svg")).toBe(true);
    expect(svg.body).toBe(SVG);
  });

  it("rejects invalid SVG filenames", async () => {
    await expect(API.createSVG({
      slug: `${PREFIX}-invalid`,
      body: SVG
    })).rejects.toMatchObject({ status: 400 });
  });

  it("retrieves SVG markup", async () => {
    const svg = await makeSVG();

    expect((await API.getSVG(svg.slug)).body).toBe(SVG);
  });

  it("lists SVGs without markup by default", async () => {
    const svg = await makeSVG();

    const result = await API.getSVGs({ search: svg.slug });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].body).toBeUndefined();
  });

  it("includes SVG markup when requested", async () => {
    const svg = await makeSVG();

    const result = await API.getSVGs({
      search: svg.slug, full: true
    });

    expect(result.items[0].body).toBe(SVG);
  });

  it("allows Super to edit a referenced SVG", async () => {
    const svg = await makeSVG();
    await makeDeck(svg.slug);

    const updated = await API.updateSVG(svg.slug, {
      body: "<svg></svg>"
    });

    expect(updated.body).toBe("<svg></svg>");
  });

  it("blocks deletion of a referenced SVG", async () => {
    const svg = await makeSVG();
    await makeDeck(svg.slug);

    await expect(API.deleteSVG(svg.slug))
      .rejects.toMatchObject({ status: 409 });
  });

  it("creates multiple SVG records", async () => {
    const slugs = [
      `${PREFIX}-bulk-a.svg`,
      `${PREFIX}-bulk-b.svg`
    ];

    const result = await API.bulkCreateSVGs(slugs);

    expect(result.map(s => s.slug)).toEqual(slugs);
  });

  it("rejects a duplicate bulk SVG import without partial creation", async () => {
    const existing = await makeSVG();
    const newSlug = `${PREFIX}-bulk-unused.svg`;

    await expect(API.bulkCreateSVGs([newSlug, existing.slug]))
      .rejects.toMatchObject({ status: 409 });

    expect(await db.svg.findUnique({
      where: { slug: newSlug }
    })).toBeNull();
  });

  it("deletes an unused SVG", async () => {
    const svg = await makeSVG();

    expect(await API.deleteSVG(svg.slug)).toEqual({ deleted: true });

    await expect(API.getSVG(svg.slug))
      .rejects.toMatchObject({ status: 404 });
  });

  it("includes shared assets but excludes production Versions", async () => {
    const image = await makeImage();
    const svg = await makeSVG();
    const deck = await makeDeck(image.slug);

    const shared = await db.audio.create({
      data: {
        slug: `${PREFIX}-shared-audio`,
        title: "Shared Audio"
      }
    });

    const version = await db.audio.create({
      data: {
        slug: `${PREFIX}-version`,
        title: "Production Version",
        librarySlug: deck.slug
      }
    });

    const assets = await API.getAssets({ search: PREFIX });
    const slugs = assets.map(a => a.slug);

    expect(slugs).toContain(image.slug);
    expect(slugs).toContain(svg.slug);
    expect(slugs).toContain(shared.slug);
    expect(slugs).not.toContain(version.slug);
  });

});