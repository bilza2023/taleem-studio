function clone(value) {
  return typeof value === "string"
    ? JSON.parse(value)
    : JSON.parse(JSON.stringify(value));
}

function validTime(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// Normalize for the existing timeline machinery only.
// Never write this normalized deck back to Library.

export function toTimelineDeck(body) {
  if (!body) throw new Error("Deck content unavailable.");

  const deck = clone(body);
  const slides = deck.slides ?? deck.deck;

  if (!Array.isArray(slides) || !slides.length)
    throw new Error("Deck contains no slides.");

  return { ...deck, slides };
}

export function parseTimingShell(value) {
  if (!value) return null;

  const shell = clone(value);

  if (!shell.deckSlug || !shell.structureHash || !Array.isArray(shell.deck))
    throw new Error("Invalid timing shell.");

  return shell;
}

function checkStructure(item, shell) {
  if (!item || !shell || item.name !== shell.name || item.type !== shell.type)
    throw new Error("Timing item structure mismatch.");

  const items = item.spItems ?? [];
  const shells = shell.spItems ?? [];

  if (items.length !== shells.length)
    throw new Error("Side panel structure mismatch.");
}

function patchDisplayItem(item, shell) {
  checkStructure(item, shell);

  if (validTime(shell.showAt)) item.showAt = shell.showAt;

  (item.spItems ?? []).forEach((child, i) =>
    patchDisplayItem(child, shell.spItems[i])
  );
}

// Apply existing Version timings to a local display copy.

export function applyShellToTimeline(body, timings) {
  const deck = toTimelineDeck(body);
  const shell = parseTimingShell(timings);

  if (!shell) return deck;

  if (deck.slides.length !== shell.deck.length)
    throw new Error("Version timings do not match the deck.");

  deck.slides.forEach((slide, i) => {
    const timing = shell.deck[i];

    if (slide.name !== timing.name || slide.type !== timing.type ||
        slide.data.length !== timing.data.length)
      throw new Error("Slide structure mismatch.");

    if (validTime(timing.start)) slide.start = timing.start;
    if (validTime(timing.end)) slide.end = timing.end;

    slide.data.forEach((item, j) => {
      patchDisplayItem(item, timing.data[j]);
    });
  });

  return deck;
}

function copyItemTimings(item, shell) {
  checkStructure(item, shell);

  if (item.showAt !== undefined || shell.showAt !== undefined) {
    if (!validTime(item.showAt))
      throw new Error("Invalid item timing.");

    shell.showAt = item.showAt;
  }

  (item.spItems ?? []).forEach((child, i) =>
    copyItemTimings(child, shell.spItems[i])
  );
}

// Use an authoritative server-generated timing shell.
// Preserve its deckSlug, structureHash and item structure.

export function buildTimingShell(template, timedDeck) {
  const shell = parseTimingShell(template);

  if (!shell) throw new Error("Timing shell unavailable.");

  const deck = toTimelineDeck(timedDeck);

  if (deck.slides.length !== shell.deck.length)
    throw new Error("Slide count mismatch.");

  let previousEnd = null;

  deck.slides.forEach((slide, i) => {
    const timing = shell.deck[i];

    if (slide.name !== timing.name || slide.type !== timing.type ||
        slide.data.length !== timing.data.length)
      throw new Error("Slide structure mismatch.");

    if (!validTime(slide.start) || !validTime(slide.end) ||
        slide.end <= slide.start ||
        (previousEnd !== null && slide.start !== previousEnd))
      throw new Error(`Invalid timings on slide ${i + 1}.`);

    timing.start = slide.start;
    timing.end = slide.end;
    previousEnd = slide.end;

    slide.data.forEach((item, j) =>
      copyItemTimings(item, timing.data[j])
    );
  });

  return shell;
}