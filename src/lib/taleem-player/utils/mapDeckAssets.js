

import { ContentType, EqSidePanelType } from "../enums/index.js";

// Applies fn(src) to every image path in a V3 deck.
export function mapDeckAssets(deck, fn) {
  if (!deck) return deck;

  const map = src => typeof src === "string" ? fn(src) : src;

  // Deck background
  if (deck.background?.backgroundImage) {
    deck.background.backgroundImage = map(deck.background.backgroundImage);
  }

  // Slide content
  for (const slide of deck.slides ?? []) {
    for (const item of slide.data ?? []) {
      // Regular image components
      if (item?.name === ContentType.IMAGE) {
        item.content = map(item.content);
      }

      // ImageGrid items
      if (item?.name === ContentType.ITEM && item.content?.image) {
        item.content.image = map(item.content.image);
      }

      // EQ side-panel images
      for (const spItem of item?.spItems ?? []) {
        if (spItem?.name === EqSidePanelType.IMAGE) {
          spItem.content = map(spItem.content);
        }
      }
    }
  }

  return deck;
}
