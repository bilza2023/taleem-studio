
// /src/lib/utils/player-utils/mapDeckAssets.js
// Walks every image location in a deck and replaces each src with fn(src).
// This is the ONLY place that knows where images live.

import { ContentType } from "$lib/taleem-specs/enums";

export function mapDeckAssets(deck, fn) {
    if (!deck) return deck;

    // Background image
    if (deck.background?.backgroundImage) {
        deck.background.backgroundImage = fn(deck.background.backgroundImage);
    }

    // for (const slide of deck.deck ?? []) {
    for (const slide of deck.deck ?? deck.slides ?? []) {
        for (const item of slide.data ?? []) {

            // Regular image components
            if (item?.name === ContentType.IMAGE) {
                item.content = fn(item.content);
            }

            // ImageGrid: nested image inside item.content
            if (item?.name === "item" && item.content && typeof item.content === "object" && item.content.image) {
                item.content.image = fn(item.content.image);
            }

            // EQ side-panel images (new name schema and legacy type schema)
            if (Array.isArray(item?.spItems)) {
                for (const spItem of item.spItems) {
                    if (spItem?.name === "image" || spItem?.type === "image") {
                        spItem.content = fn(spItem.content);
                    }
                }
            }
        }
    }

    return deck;
}
