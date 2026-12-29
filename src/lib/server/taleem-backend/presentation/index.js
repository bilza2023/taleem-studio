import { zodPresentation } from "./schema.js";

function getSlides(deck) {
  if (!Array.isArray(deck?.slides) || !deck.slides.length)
    throw new Error("Deck must contain slides");
  return deck.slides;
}

export function extractPresentation(deck) {
  return zodPresentation.parse({
    version: "presentation-v1",
    slides: getSlides(deck).map(s => ({
      type: s.type, start: s.start, end: s.end,
      data: s.data.map(({ name, showAt }) =>
        showAt === undefined ? { name } : { name, showAt })
    }))
  });
}

export function injectPresentation(deck, presentation) {
  const slides = getSlides(deck);
  const p = zodPresentation.parse(presentation);

  // Validate structural compatibility.
  if (slides.length !== p.slides.length)
    throw new Error("Slide count mismatch");

  for (let i = 0; i < slides.length; i++) {
    const a = slides[i], b = p.slides[i];

    if (a?.type !== b.type)
      throw new Error(`Slide ${i + 1}: type mismatch`);

    if (!Array.isArray(a.data) || a.data.length !== b.data.length)
      throw new Error(`Slide ${i + 1}: item count mismatch`);

    for (let j = 0; j < a.data.length; j++) {
      if (a.data[j]?.name !== b.data[j].name)
        throw new Error(`Slide ${i + 1}, item ${j + 1}: name mismatch`);
    }
  }

  // Inject timings only after successful matching.
  const out = structuredClone(deck);

  p.slides.forEach((s, i) => {
    const target = out.slides[i];
    target.start = s.start;
    target.end = s.end;

    s.data.forEach((item, j) => {
      if (item.showAt === undefined) delete target.data[j].showAt;
      else target.data[j].showAt = item.showAt;
    });
  });

  return out;
}