
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateDeck } from "../src/lib/taleem-player/specs/validateDeck.js";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, "bulk-upload.json");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const OVERWRITE = args.includes("--overwrite");

async function main() {
  const raw = JSON.parse(await readFile(FILE, "utf8"));
  const courseSlug = raw.courseSlug || "fbise9math";
  const groupSlug = raw.groupSlug || raw.exercise;
  const decks = raw.decks;

  if (!groupSlug || !Array.isArray(decks) || !decks.length) {
    throw new Error("JSON must contain exercise/groupSlug and a non-empty decks array.");
  }

  const seen = new Set();
  const errors = [];

  for (const [i, item] of decks.entries()) {
    if (!item.slug || !item.deck) {
      errors.push(`Deck ${i + 1}: missing slug or deck object.`);
      continue;
    }
    if (seen.has(item.slug)) errors.push(`Duplicate slug: ${item.slug}`);
    seen.add(item.slug);

    const result = validateDeck(item.deck);
    if (!result.success) {
      errors.push(`${item.slug}: ${JSON.stringify(result.errors)}`);
    }
  }

  if (errors.length) {
    console.error("\nVALIDATION FAILED:\n" + errors.join("\n"));
    process.exitCode = 1;
    return;
  }

  const group = await prisma.group.findUnique({
    where: {
      courseSlug_slug: { courseSlug, slug: groupSlug }
    }
  });

  if (!group) {
    throw new Error(`Group not found: ${courseSlug}/${groupSlug}`);
  }

  const existing = await prisma.library.findMany({
    where: { slug: { in: decks.map(d => d.slug) } },
    select: { slug: true, status: true }
  });

  const existingMap = new Map(existing.map(x => [x.slug, x]));
  const conflicts = decks.filter(d => existingMap.has(d.slug));

  const published = conflicts.filter(
    d => existingMap.get(d.slug).status === "PUBLISHED"
  );

  if (published.length) {
    throw new Error(
      "Published decks cannot be overwritten: " +
      published.map(d => d.slug).join(", ")
    );
  }

  if (conflicts.length && !OVERWRITE) {
    throw new Error(
      "These slugs already exist. Use --overwrite for DRAFT records:\n" +
      conflicts.map(d => d.slug).join("\n")
    );
  }

  console.log(`\nExercise: ${groupSlug}`);
  console.log(`Total decks: ${decks.length}`);
  console.log(`New: ${decks.length - conflicts.length}`);
  console.log(`Existing drafts to update: ${conflicts.length}`);
  console.log(`Mode: ${DRY_RUN ? "DRY RUN" : "IMPORT"}`);

  if (DRY_RUN) {
    console.log("\nValidation successful. No database changes made.");
    return;
  }

  await prisma.$transaction(async tx => {
    for (const [index, item] of decks.entries()) {
      const data = {
        title: item.deck.name,
        type: "PLAYER",
        body: JSON.stringify(item.deck)
      };

      if (existingMap.has(item.slug)) {
        await tx.library.update({
          where: { slug: item.slug },
          data
        });
      } else {
        await tx.library.create({
          data: {
            slug: item.slug,
            ...data,
            status: "DRAFT",
            courseSlug,
            groupSlug,
            sortOrder: index
          }
        });
      }

      console.log(`  ✓ ${item.slug}`);
    }
  });

  console.log(`\nSuccessfully imported ${decks.length} decks.`);
}

main()
  .catch(error => {
    console.error("\nBULK UPLOAD FAILED:", error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
