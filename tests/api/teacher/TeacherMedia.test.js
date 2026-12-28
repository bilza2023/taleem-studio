import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { TeacherMedia } from "../../../src/lib/server/taleem-backend/teacher/teacherMedia/TeacherMedia.js";

const prefix = `test-media-${randomUUID()}`;
const imageSlug = `${prefix}.webp`;
const svgSlug = `${prefix}.svg`;
const audioSlug = `${prefix}.opus`;
const versionSlug = `${prefix}-version`;
const body = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';

beforeAll(async () => {
  await db.image.create({
    data: { slug: imageSlug, title: prefix, tags: '["math"]' }
  });

  await db.svg.create({
    data: { slug: svgSlug, title: prefix, body, tags: '["science"]' }
  });

  await db.audio.create({
    data: { slug: audioSlug, title: prefix }
  });

  await db.course.create({ data: { slug: prefix, title: prefix } });
  await db.group.create({
    data: { slug: "chapter", courseSlug: prefix, title: "Chapter" }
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
  await db.audio.deleteMany({ where: { slug: { in: [audioSlug, versionSlug] } } });
  await db.library.deleteMany({ where: { slug: prefix } });
  await db.group.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.svg.deleteMany({ where: { slug: svgSlug } });
  await db.image.deleteMany({ where: { slug: imageSlug } });
});

describe("TeacherMedia", () => {
  it("lists Images", async () => {
    const result = await TeacherMedia.getImages({ search: prefix });
    expect(result.total).toBe(1);
    expect(result.items[0].slug).toBe(imageSlug);
  });

  it("gets an Image", async () => {
    const result = await TeacherMedia.getImage(imageSlug);
    expect(result.slug).toBe(imageSlug);
    expect(result.tags).toEqual(["math"]);
  });

  it("rejects a missing Image", async () => {
    await expect(TeacherMedia.getImage(`${prefix}-missing.webp`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("lists SVGs without their bodies", async () => {
    const result = await TeacherMedia.getSVGs({ search: prefix });
    expect(result.total).toBe(1);
    expect(result.items[0].slug).toBe(svgSlug);
    expect(result.items[0]).not.toHaveProperty("body");
  });

  it("gets a complete SVG", async () => {
    const result = await TeacherMedia.getSVG(svgSlug);
    expect(result.body).toBe(body);
    expect(result.tags).toEqual(["science"]);
  });

  it("rejects a missing SVG", async () => {
    await expect(TeacherMedia.getSVG(`${prefix}-missing.svg`))
      .rejects.toMatchObject({ status: 404 });
  });

  it("lists the combined Media catalogue", async () => {
    const result = await TeacherMedia.getAssets({ search: prefix });
    expect(result.map(item => item.slug).sort())
      .toEqual([imageSlug, svgSlug, audioSlug].sort());
  });

  it("excludes production Versions from shared Media", async () => {
    const result = await TeacherMedia.getAssets({ search: prefix });
    expect(result.some(item => item.slug === versionSlug)).toBe(false);
  });

  it("identifies Media types correctly", async () => {
    const result = await TeacherMedia.getAssets({ search: prefix });
    expect(result.map(item => item.type).sort())
      .toEqual(["audio", "image", "svg"]);
  });

  it("exposes read-only methods", () => {
    expect(Object.keys(TeacherMedia).sort()).toEqual([
      "getAssets", "getImage", "getImages", "getSVG", "getSVGs"
    ]);
  });
});