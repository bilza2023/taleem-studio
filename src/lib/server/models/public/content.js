import { db } from "../../db.js";
import { shape } from "../../system";


const LIST_SELECT = {
  slug: true, title: true, description: true, thumbnail: true,
  type: true, status: true, courseSlug: true, groupSlug: true,
  sortOrder: true, allowCommunication: true, createdAt: true,
  updatedAt: true, tags: true
};


// Public: pinned lessons from the public blog course only.
export async function getPinned() {
  const items = await db.library.findMany({
    where: {
      status: "PUBLISHED",
      courseSlug: "blog",
      tags: { contains: '"pinned"' }
    },
    select: LIST_SELECT,
    orderBy: { sortOrder: "asc" }
  });

  return items.map(shape);
}