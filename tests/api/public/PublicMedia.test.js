import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { PublicMedia } from "../../../src/lib/server/taleem-backend/public/publicMedia/PublicMedia.js";

const prefix = `test-public-media-${randomUUID()}`;
const imageSlug = `${prefix}.webp`;
const svgSlug = `${prefix}.svg`;
const audioSlug = `${prefix}-one.opus`;
const audioTwo = `${prefix}-two.opus`;
const versionSlug = `${prefix}-version`;
const body = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';

beforeAll(async () => {
  await db.image.create({
    data: { slug: imageSlug, title: prefix }
  });

  await db.svg.create({
    data: { slug: svgSlug, title: prefix, body }
  });

  await db.audio.createMany({
    data: [
      { slug: audioSlug, title: prefix, tags: '["sample"]' },
      { slug: audioTwo, title: prefix }
    ]
  });

  await db.course.create({ data: { slug: prefix, title: prefix } });
  await db.group.create({
    data: { courseSlug: prefix, slug: "chapter", title: "Chapter" }
  });

  await db.library.create({
    data: {
      slug: prefix, title: prefix, type: ContentType.PLAYER,
      courseSlug: prefix, groupSlug: "chapter"
    }
  });

  await db.audio.create({
    data: { slug: versionSlug, title: prefix, librarySlug: prefix }
  });
});

afterAll(async () => {
  await db.audio.deleteMany({
    where: { slug: { in: [audioSlug, audioTwo, versionSlug] } }
  });
  await db.library.deleteMany({ where: { slug: prefix } });
  await db.group.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.svg.deleteMany({ where: { slug: svgSlug } });
  await db.image.deleteMany({ where: { slug: imageSlug } });
});

describe("PublicMedia", () => {
  it("lists public Images", async () => {
    const result = await PublicMedia.getImages({ search: prefix });
    expect(result.total).toBe(1);
    expect(result.items[0].slug).toBe(imageSlug);
  });

  it("gets an Image", async () => {
    expect((await PublicMedia.getImage(imageSlug)).slug).toBe(imageSlug);
  });

  it("lists public SVGs", async () => {
    const result = await PublicMedia.getSVGs({ search: prefix });
    expect(result.items[0].slug).toBe(svgSlug);
  });

  it("gets complete SVG markup", async () => {
    expect((await PublicMedia.getSVG(svgSlug)).body).toBe(body);
  });

  it("lists shared Audios", async () => {
    const result = await PublicMedia.getAudios({ search: prefix });
    expect(result.total).toBe(2);
    expect(result.items.map(item => item.slug).sort())
      .toEqual([audioSlug, audioTwo].sort());
  });

  it("supports Audio pagination", async () => {
    const first = await PublicMedia.getAudios({ search: prefix, page: 1, pageSize: 1 });
    const second = await PublicMedia.getAudios({ search: prefix, page: 2, pageSize: 1 });

    expect(first.pages).toBe(2);
    expect(first.items).toHaveLength(1);
    expect(second.items).toHaveLength(1);
    expect(first.items[0].slug).not.toBe(second.items[0].slug);
  });

  it("gets shared Audio with parsed tags", async () => {
    const result = await PublicMedia.getAudio(audioSlug);
    expect(result.slug).toBe(audioSlug);
    expect(result.tags).toEqual(["sample"]);
  });

  it("never exposes production Versions", async () => {
    await expect(PublicMedia.getAudio(versionSlug))
      .rejects.toMatchObject({ status: 404 });
  });

  it("does not expose production metadata", async () => {
    const result = await PublicMedia.getAudio(audioSlug);
    expect(result).not.toHaveProperty("uploadedById");
    expect(result).not.toHaveProperty("timings");
    expect(result).not.toHaveProperty("retimingAssignedToId");
  });

  it("rejects nonexistent Audio", async () => {
    await expect(PublicMedia.getAudio(`${prefix}-missing`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects an omitted Audio ID", async () => {
    await expect(PublicMedia.getAudio()).rejects.toMatchObject({ status: 400 });
  });

  it.each([
    { page: 0 }, { page: -1 }, { page: 1.5 },
    { pageSize: 0 }, { pageSize: 201 }
  ])("rejects invalid pagination %j", async filters => {
    await expect(PublicMedia.getAudios(filters))
      .rejects.toMatchObject({ status: 400 });
  });

  it("exposes read-only methods", () => {
    expect(Object.keys(PublicMedia).sort()).toEqual([
      "getAudio", "getAudios", "getImage", "getImages", "getSVG", "getSVGs"
    ]);
  });
});