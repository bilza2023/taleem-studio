import db from "../../../db.js";
import { config } from "../../../../config.js";
import { fail } from "../../../system/fail.js";
import { makeAssetHandlers, str, shape } from "../../../modules/_asset.js";
import * as svg from "../../../modules/svg.js";
import { join, basename, extname } from "node:path";
import { mkdir, open, access, unlink } from "node:fs/promises";

const images = makeAssetHandlers("image");
const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

function imagePath(slug) {
  if (!slug || basename(slug) !== slug || /[\\/]/.test(slug))
    fail(400, "Invalid Image filename.");

  if (!IMAGE_EXTENSIONS.includes(extname(slug).toLowerCase()))
    fail(400, "Unsupported Image extension.");

  return join(config.imageDir, slug);
}

async function removeFile(path) {
  try {
    await unlink(path);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}

function references(value, names) {
  if (typeof value === "string") {
    let decoded = value;

    try {
      decoded = decodeURIComponent(value);
    } catch {}

    return names.some(name =>
      value.toLowerCase().includes(name) ||
      decoded.toLowerCase().includes(name)
    );
  }

  if (value && typeof value === "object")
    return Object.values(value).some(v => references(v, names));

  return false;
}

async function requireUnused(client, slug, isSVG = false) {
  const names = [slug.toLowerCase()];

  if (isSVG && !slug.toLowerCase().endsWith(".svg"))
    names.push(`${slug.toLowerCase()}.svg`);

  const items = await client.library.findMany({
    select: { slug: true, body: true, thumbnail: true }
  });

  for (const item of items) {
    let body = item.body;

    try {
      body = JSON.parse(body);
    } catch {}

    if (references(body, names) || references(item.thumbnail, names))
      fail(409, `Asset is used by Library item "${item.slug}".`);
  }

  const [courses, groups] = await Promise.all([
    client.course.findMany({ select: { slug: true, thumbnail: true } }),
    client.group.findMany({ select: { slug: true, thumbnail: true } })
  ]);

  if ([...courses, ...groups].some(item => references(item.thumbnail, names)))
    fail(409, "Asset is used as a Course or Group thumbnail.");
}

export const SuperMedia = {

  // Images

  async getImages(filters = {}) {
    return images.list(filters);
  },

  async getImage(imageId) {
    return images.get({ slug: imageId });
  },

  async createImage(input) {
    const slug = str(input.slug);
    const path = imagePath(slug);

    try {
      await access(path);
    } catch (err) {
      if (err.code === "ENOENT") fail(404, "Image file not found.");
      throw err;
    }

    return images.create({ ...input, slug });
  },

  async uploadImage(input) {
    const file = input.file;

    if (!file || typeof file.arrayBuffer !== "function")
      fail(400, "Image file is required.");

    if (!IMAGE_TYPES.includes(file.type))
      fail(400, "Unsupported Image type.");

    const slug = str(file.name);
    const path = imagePath(slug);
    const buffer = Buffer.from(await file.arrayBuffer());

    if (!buffer.length) fail(400, "Empty Image file.");

    await mkdir(config.imageDir, { recursive: true });

    let created = false;

    try {
      const handle = await open(path, "wx");
      created = true;

      try {
        await handle.writeFile(buffer);
      } finally {
        await handle.close();
      }

      return await images.create({
        slug,
        title: input.title,
        tags: input.tags
      });
    } catch (err) {
      if (created) await removeFile(path);
      if (err.code === "EEXIST") fail(409, "Image already exists.");
      throw err;
    }
  },

  async updateImage(imageId, changes) {
    return images.update({ slug: imageId, changes });
  },

  async deleteImage(imageId) {
    const slug = str(imageId);
    const path = imagePath(slug);

    await db.$transaction(async tx => {
      const item = await tx.image.findUnique({ where: { slug } });
      if (!item) fail(404, "Image not found.");

      await requireUnused(tx, slug);
      await tx.image.delete({ where: { slug } });
    });

    try {
      await removeFile(path);
    } catch {
      return { deleted: true, cleanupPending: true };
    }

    return { deleted: true };
  },

  // SVGs

  async getSVGs(filters = {}) {
    return svg.list(filters);
  },

  async getSVG(svgId) {
    return svg.get({ slug: svgId });
  },

  async createSVG(input) {
    return svg.create(input);
  },

  async updateSVG(svgId, changes) {
    return svg.update({ slug: svgId, changes });
  },

  async bulkCreateSVGs(slugs) {
    return svg.bulkCreate({ slugs });
  },

  async deleteSVG(svgId) {
    const slug = str(svgId);

    return db.$transaction(async tx => {
      const item = await tx.svg.findUnique({ where: { slug } });
      if (!item) fail(404, "SVG not found.");

      await requireUnused(tx, slug, true);
      await tx.svg.delete({ where: { slug } });

      return { deleted: true };
    });
  },

  // Combined shared Media catalogue

  async getAssets(filters = {}) {
    const search = str(filters.search);
    const where = search ? {
      OR: [
        { slug: { contains: search } },
        { title: { contains: search } }
      ]
    } : {};

    const select = {
      slug: true, title: true, tags: true, createdAt: true
    };

    const [images, svgs, audios] = await Promise.all([
      db.image.findMany({ where, select }),
      db.svg.findMany({ where, select }),
      db.audio.findMany({
        where: { ...where, librarySlug: null },
        select
      })
    ]);

    return [
      ...images.map(item => ({ type: "image", ...shape(item) })),
      ...svgs.map(item => ({ type: "svg", ...shape(item) })),
      ...audios.map(item => ({ type: "audio", ...shape(item) }))
    ];
  }
};