
// src/lib/timings/mergeTimings.js

import { buildTapList } from "./buildTapList.js";

const round = (t) => Math.round(t * 10) / 10;

function fail(message) {
	return { ok: false, error: message };
}

// taps: seconds from recording start, one per Enter (in order)
// duration: total recording length in seconds
export function mergeTimings(deck, taps, duration) {
	const targets = buildTapList(deck);
	if (!targets.length) return fail("Deck has no slides");
	if (!Array.isArray(taps)) return fail("Invalid timing marks");

	const needed = targets.length - 1;
	const count = Math.min(taps.length, needed);
	const end = round(duration);

	if (!Number.isFinite(end) || end <= 0) return fail("Invalid recording duration");

	const times = [0];

	for (let i = 0; i < count; i++) {
		const t = taps[i];
		if (!Number.isFinite(t) || t < 0) return fail(`Invalid timing mark ${i + 1}`);

		const value = round(t);
		if (value <= times[times.length - 1]) {
			return fail(`Timing marks ${i} and ${i + 1} are too close or out of order`);
		}
		if (value >= end) return fail("A timing mark is beyond the recording duration");
		times.push(value);
	}

	const out = structuredClone(deck);
	const slides = out.slides;
	const markedTargets = targets.slice(0, times.length);
	const updatedSlideStarts = new Set();

	// Apply only targets for which a mark exists.
	markedTargets.forEach((target, k) => {
		const slide = slides[target.slide];
		const isFirstOfSlide = k === 0 || targets[k - 1].slide !== target.slide;

		if (isFirstOfSlide) {
			slide.start = times[k];
			updatedSlideStarts.add(target.slide);
		}

		if (target.item !== null) {
			slide.data[target.item].showAt = times[k];
		}
	});

	// Update a slide's end only when the next slide's start was marked.
	for (let s = 0; s < slides.length - 1; s++) {
		if (updatedSlideStarts.has(s + 1)) {
			slides[s].end = slides[s + 1].start;
		}
	}

	// The recording duration is the final end only when every target was marked.
	const complete = times.length === targets.length;
	if (complete) {
		slides[slides.length - 1].end = end;
	}

	// Validate the resulting slide ranges.
	for (let s = 0; s < slides.length; s++) {
		const slide = slides[s];

		if (!Number.isFinite(slide.start) || !Number.isFinite(slide.end)) {
			return fail(`Slide ${s + 1} has invalid start or end timing`);
		}

		if (slide.start < 0 || slide.start >= slide.end) {
			return fail(`Slide ${s + 1} has an invalid or zero-length timing range`);
		}
	}

	return { ok: true, deck: out };
}
