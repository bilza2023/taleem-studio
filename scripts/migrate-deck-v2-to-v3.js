
import { PrismaClient } from "@prisma/client";
// Adjust this import to the actual location of validateDeck.js.
import { validateDeck } from "../src/lib/taleem-player/specs/validateDeck.js";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const REMOVE = new Set(["table", "keyIdeasSlide", "twoColumnText"]);

function migrateSlide(slide) {
  if (REMOVE.has(slide.type)) return null;

  const result = { ...slide };

  switch (slide.type) {
    case "eq":
      result.data = (slide.data ?? []).map(line => ({
        name: line.type,
        content: line.content,
        ...(line.showAt !== undefined && { showAt: line.showAt }),
        spItems: (line.spItems ?? []).map(item => ({
          name: item.type,
          content: item.content
        }))
      }));
      break;

    case "titleAndSubtitle":
    case "titleAndPara":
      result.type = "titleAndText";
      result.data = (slide.data ?? []).map(item => ({
        ...item,
        name: item.name === "subtitle" || item.name === "para" ? "text" : item.name
      }));
      break;

    case "fillImage":
      result.type = "imageSlide";
      result.layout = "fill";
      break;

    case "imageLeftBulletsRight":
      result.type = "imageAndBullets";
      result.layout = "image-left";
      break;

    case "imageRightBulletsLeft":
      result.type = "imageAndBullets";
      result.layout = "image-right";
      break;
  }

  return result;
}

function migrateDeck(oldDeck, libraryTitle) {
  const slides = (oldDeck.deck ?? [])
    .map(migrateSlide)
    .filter(Boolean);

  const deck = {
    version: "deck-v3",
    name: oldDeck.name || libraryTitle,
    theme: oldDeck.theme || "blue",
    ...(oldDeck.audio !== undefined && { audio: oldDeck.audio }),
    ...(oldDeck.background !== undefined && { background: oldDeck.background }),
    slides
  };

  if (!deck.theme) throw new Error("Missing theme");
  if (!deck.name) throw new Error("Missing deck name");

  const validation = validateDeck(deck);
  if (!validation.success) {
    throw new Error(JSON.stringify(validation.errors, null, 2));
  }

  return validation.data;
}

async function main() {
  const records = await prisma.library.findMany({
    where: { body: { not: null } },
    select: { slug: true, title: true, type: true, body: true }
  });

  const eligible = [];

  for (const record of records) {
    let body;
    try {
      body = JSON.parse(record.body);
    } catch {
      continue;
    }

    const explicitV2 = body.version === "deck-v2";
    const implicitV2 =
      body.version == null &&
      record.type === "PLAYER" &&
      Array.isArray(body.deck);

    if (explicitV2 || implicitV2) {
      eligible.push({ ...record, oldDeck: body });
    }
  }

  console.log(`Found ${eligible.length} V2 decks`);

  const updates = [];
  const errors = [];
  let removed = 0;

  for (const record of eligible) {
    try {
      const migrated = migrateDeck(record.oldDeck, record.title);
      const oldCount = record.oldDeck.deck.length;
      removed += oldCount - migrated.slides.length;
      updates.push({
        slug: record.slug,
        body: JSON.stringify(migrated)
      });
    } catch (error) {
      errors.push({ slug: record.slug, error: error.message });
    }
  }

  console.log(`Valid: ${updates.length}`);
  console.log(`Failed: ${errors.length}`);
  console.log(`Slides removed: ${removed}`);
  if (errors.length) console.table(errors);

  if (!APPLY) {
    console.log("\nDRY RUN — database unchanged.");
    return;
  }

  if (errors.length) {
    throw new Error("Migration cancelled: fix validation errors first.");
  }

  await prisma.$transaction(
    updates.map(item =>
      prisma.library.update({
        where: { slug: item.slug },
        data: { body: item.body }
      })
    )
  );

  console.log(`Updated ${updates.length} decks successfully.`);
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
