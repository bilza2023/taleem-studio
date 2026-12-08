
// src/lib/timings/loadDeck.js

import { send } from "$lib/send";
import { normalizeDeck } from "$lib/timings/normalizeDeck.js";

export async function loadDeck(slug) {
	if (!slug) throw new Error("No slug in URL (?slug=...)");

	const item = await send("library", "get", { slug });
	if (!item) throw new Error(`"${slug}" not found`);
	if (item.type !== "PLAYER") throw new Error(`"${slug}" is a ${item.type}, not a Player.`);
	if (!item.body?.trim()) throw new Error(`"${slug}" has no deck yet — build it in the Editor first.`);

	const deck = normalizeDeck(JSON.parse(item.body));
	if (!deck.slides?.length) throw new Error(`"${slug}" has no slides.`);

	return { item, deck };
}
