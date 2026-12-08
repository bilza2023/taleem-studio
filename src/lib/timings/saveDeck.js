
// src/lib/timings/saveDeck.js

import { send } from "$lib/send";
import { validateDeck } from "$lib/taleem-player";
import { normalizeDeck } from "$lib/timings/normalizeDeck.js";

export async function saveDeck(slug, deck) {
	const presentation = normalizeDeck(deck);
	const r = validateDeck(presentation);

	if (!r.success) {
		const err = r.errors?.[0];
		throw new Error(
			`${err?.path?.length ? `${err.path.join(".")} — ` : ""}${err?.message ?? "Invalid deck"}`
		);
	}

	await send("library", "update", {
		slug,
		changes: { body: JSON.stringify(r.data) }
	});

	return r.data;
}
