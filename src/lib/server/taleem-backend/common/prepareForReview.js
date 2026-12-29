
import { injectPresentation } from "../presentation/index.js";

export function prepareForReview(deckId, version) {
  const library = version?.library;

  if (!library || library.slug !== deckId || library.type !== "PLAYER")
    throw new Error("Version does not belong to this Deck");

  if (!library.frozenAt)
    throw new Error("Deck is not frozen");

  if (!version.fileName || !version.timings)
    throw new Error("Incomplete Version");

  const body = injectPresentation(
    JSON.parse(library.body),
    JSON.parse(version.timings)
  );

  body.audio = version.fileName;

  return body;
}