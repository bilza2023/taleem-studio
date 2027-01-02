import { db } from "../db.js";
import { fail } from "../system/fail.js";

async function readDeck(tx, slug) {
  const deck = await tx.deckLibrary.findUnique({
    where: { slug },
    include: { versions: { orderBy: { number: "desc" } } }
  });

  if (!deck) fail(404, "Deck not found.");

  const v = deck.versions[0] ?? null;

  return {
    ...deck,
    activeVersionId: v?.id ?? null,
    frozenVersionId: v?.frozenAt ? v.id : null
  };
}

async function change(slug, run) {
  return db.$transaction(async tx => {
    const deck = await readDeck(tx, slug);
    const v = deck.versions[0];

    if (!v) fail(409, "Deck has no version.");

    await run(tx, v);
    return readDeck(tx, slug);
  });
}

function draft(v) {
  if (v.submittedAt || v.expertDecision || v.frozenAt || v.productionRejectedAt)
    fail(409, "Deck version is no longer editable.");
}

function pendingExpert(v) {
  if (!v.submittedAt || v.expertDecision || v.frozenAt || v.productionRejectedAt)
    fail(409, "Not awaiting Expert Review.");
}

function pendingFreeze(v) {
  if (!v.submittedAt || v.expertDecision !== "PASS" || v.frozenAt || v.productionRejectedAt)
    fail(409, "Not awaiting Deck Freeze.");
}

function parseBody(body) {
  try {
    return typeof body === "string" ? JSON.parse(body) : body;
  } catch {
    fail(400, "Invalid deck JSON.");
  }
}

function validateDeck(body) {
  const deck = parseBody(body);
  const slides = deck?.deck ?? deck?.slides;

  if (!Array.isArray(slides) || !slides.length ||
      !slides.every(s => typeof s?.type === "string" && s.type.trim()))
    fail(400, "Invalid deck content.");
}

function update(tx, v, data) {
  return tx.deckVersion.update({ where: { id: v.id }, data });
}

function successor(tx, v) {
  return tx.deckVersion.create({
    data: {
      librarySlug: v.librarySlug,
      number: v.number + 1,
      body: v.body,
      authorId: v.authorId
    }
  });
}

export const DeckWorkflow = {
  async createDeck({ slug, title, courseSlug, groupSlug, sortOrder = 0 }) {
    return db.$transaction(async tx => {
      await tx.deckLibrary.create({
        data: {
          slug, title, courseSlug, groupSlug, sortOrder,
          versions: { create: { number: 1 } }
        }
      });
      return readDeck(tx, slug);
    });
  },

  getDeck({ slug }) {
    return readDeck(db, slug);
  },

  saveDeck({ slug, body }) {
    return change(slug, async (tx, v) => {
      draft(v);
      const value = parseBody(body);

      if (!value || typeof value !== "object" || Array.isArray(value))
        fail(400, "Deck body must be a JSON object.");

      await update(tx, v, { body: JSON.stringify(value) });
    });
  },

  submitDeck({ slug }) {
    return change(slug, async (tx, v) => {
      draft(v);
      validateDeck(v.body);
      await update(tx, v, { submittedAt: new Date() });
    });
  },

  expertReview({ slug, decision, opinion = "" }) {
    return change(slug, async (tx, v) => {
      pendingExpert(v);

      const expertDecision = String(decision).toUpperCase();
      const expertOpinion = String(opinion ?? "").trim();

      if (!["PASS", "FAIL"].includes(expertDecision))
        fail(400, "Expected PASS or FAIL.");

      if (expertDecision === "FAIL" && !expertOpinion)
        fail(400, "Expert Fail requires a reason.");

      await update(tx, v, {
        expertDecision, expertOpinion, expertReviewedAt: new Date()
      });

      if (expertDecision === "FAIL") await successor(tx, v);
    });
  },

  freezeDeck({ slug, opinion = "" }) {
    return change(slug, async (tx, v) => {
      pendingFreeze(v);
      validateDeck(v.body);

      await update(tx, v, {
        frozenAt: new Date(),
        productionOpinion: String(opinion ?? "").trim()
      });
    });
  },

  rejectDeck({ slug, opinion }) {
    return change(slug, async (tx, v) => {
      pendingFreeze(v);

      const productionOpinion = String(opinion ?? "").trim();

      if (!productionOpinion)
        fail(400, "Production Reject requires a reason.");

      await update(tx, v, {
        productionRejectedAt: new Date(), productionOpinion
      });

      await successor(tx, v);
    });
  }
};