import db from "../../../db.js";
import { fail } from "../../../system/fail.js";
import { shape } from "../../../system/utils.js";
import { SuperMedia } from "../../super/superMedia/SuperMedia.js";

const audioSelect = {
  slug: true, title: true, tags: true, createdAt: true, updatedAt: true
};

export const PublicMedia = {
  getImages: SuperMedia.getImages,
  getImage: SuperMedia.getImage,
  getSVGs: SuperMedia.getSVGs,
  getSVG: SuperMedia.getSVG,

  async getAudios(filters = {}) {
    const where = { librarySlug: null };
    const search = typeof filters.search === "string" ? filters.search.trim() : "";

    if (search) where.OR = [
      { slug: { contains: search } },
      { title: { contains: search } }
    ];

    const page = Number(filters.page ?? 1);
    const pageSize = Number(filters.pageSize ?? 50);

    if (!Number.isInteger(page) || page < 1 ||
        !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200)
      fail(400, "Invalid pagination.");

    const [items, total] = await Promise.all([
      db.audio.findMany({
        where, select: audioSelect,
        skip: (page - 1) * pageSize, take: pageSize,
        orderBy: [{ createdAt: "desc" }, { slug: "asc" }]
      }),
      db.audio.count({ where })
    ]);

    return {
      items: items.map(shape), total, page, pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize))
    };
  },

  async getAudio(audioId) {
    if (typeof audioId !== "string" || !audioId.trim())
      fail(400, "Invalid Audio ID.");

    const audio = await db.audio.findFirst({
      where: { slug: audioId, librarySlug: null },
      select: audioSelect
    });

    if (!audio) fail(404, "Audio not found.");
    return shape(audio);
  }
};