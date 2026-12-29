
<!-- src/routes/super/timings/+page.svelte -->
<!-- Coordinates timing state, audio recording/sync, marking, checking and publishing. -->

<script>
	import { onMount, onDestroy } from "svelte";
	import { page } from "$app/state";
	import { config } from "$lib/config.js";
	import { buildTapList } from "$lib/timings/buildTapList.js";
	import { mergeTimings } from "$lib/timings/mergeTimings.js";
	import { createRecorder } from "$lib/timings/recorder.js";
	import { createAudioClock } from "$lib/timings/audioClock.js";
	import { loadDeck } from "$lib/timings/loadDeck.js";
	import { saveDeck } from "$lib/timings/saveDeck.js";
	import { publishAudio } from "$lib/timings/publishAudio.js";
	import { downloadFile } from "$lib/timings/downloadFile.js";
	import TimingsHeader from "$lib/timings/TimingsHeader.svelte";
	import RecordBar from "$lib/timings/RecordBar.svelte";
	import TimingsList from "$lib/timings/TimingsList.svelte";

	const AUDIO_BASE = "/content/audio/";
	const slug = page.url.searchParams.get("slug");
	const ownAudio = `${slug}.opus`;

	let item = $state.raw(null);
	let original = $state.raw(null);
	let deck = $state.raw(null);
	let merged = $state.raw(null);
	let message = $state("Loading...");
	let mode = $state("record"); // record | sync
	let activeAudio = $state(null);

	onMount(async () => {
		try {
			const loaded = await loadDeck(slug);
			item = loaded.item;
			original = loaded.deck;
			deck = loaded.deck;

			// Deck-specific audio takes priority over shared deck.audio.
			const token = localStorage.getItem("taleem-admin-token");
			const res = await fetch(
				`${config.basePath}/super/timings/publish?slug=${encodeURIComponent(slug)}`,
				{ headers: token ? { Authorization: `Bearer ${token}` } : {} }
			);
			const audioStatus = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(audioStatus.error ?? `Audio check failed (${res.status})`);

			activeAudio = audioStatus.exists ? ownAudio : loaded.deck.audio ?? null;
			mode = activeAudio ? "sync" : "record";
			message = "";
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		}
	});

	const list = $derived(deck ? buildTapList(deck) : []);
	const last = $derived(list.length - 1);

	const times = $derived(list.map((t) => {
		const s = deck.slides[t.slide];
		return t.item === null ? s.start : s.data[t.item]?.showAt;
	}));

	let stickyTop = $state(0);

	onMount(() => {
		const header = [...document.querySelectorAll("header, nav")].find((el) =>
			["fixed", "sticky"].includes(getComputedStyle(el).position)
		);
		stickyTop = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
	});

	let clock = null;
	let cursor = $state(0);
	let status = $state("idle"); // idle | starting | recording | paused | stopped
	let marks = $state([]);
	let elapsed = $state(0);
	let note = $state("");
	let canDownload = $state(false);
	let saveStatus = $state(null); // null | saving | saved | error
	let publishing = $state(false);
	let blob = $state.raw(null);

	let audioPublished = false;
	let raf = 0;

	const lastMark = $derived(marks.length ? marks[marks.length - 1] : null);
	const busy = $derived(saveStatus === "saving");

	function tick() {
		elapsed = clock?.now() ?? 0;
		if (status === "recording") raf = requestAnimationFrame(tick);
	}

	function dropClock() {
		clock?.reset();
		clock?.destroy?.();
		clock = null;
	}

	async function start() {
		if (publishing || (blob && !audioPublished)) {
			note = "Publish or download the previous recording before starting another.";
			return;
		}

		stopCheck();
		note = "";
		status = "starting";
		dropClock();

		try {
			if (mode === "record") {
				clock = createRecorder();
			} else {
				clock = createAudioClock(AUDIO_BASE + activeAudio);
				clock.onEnded(() => {
					if (status === "recording") stop();
				});
			}
			await clock.start();
		} catch (err) {
			dropClock();
			status = "idle";
			note = mode === "record"
				? `Microphone not available: ${err?.message ?? err}`
				: `${err?.message ?? err}`;
			return;
		}

		deck = original;
		merged = null;
		saveStatus = null;
		marks = [0];
		cursor = 0;
		canDownload = false;
		blob = null;
		audioPublished = false;
		status = "recording";
		tick();
	}

	function pause() {
		clock.pause();
		status = "paused";
		cancelAnimationFrame(raf);
		elapsed = clock.now();
	}

	function resume() {
		clock.resume();
		status = "recording";
		tick();
	}

	// Stop only captures the recording and prepares any available timings.
	async function stop() {
		if (!clock || status === "stopped") return;

		cancelAnimationFrame(raf);
		status = "stopped";

		const out = await clock.stop();
		if (!out) return;

		elapsed = out.duration;

		if (mode === "record") {
			blob = out.blob;
			canDownload = true;
		}

		const res = mergeTimings(original, $state.snapshot(marks).slice(1), out.duration);

		if (res.ok) {
			merged = res.deck;
			deck = res.deck;
			note = "Timings prepared — not saved yet. You can save the deck independently.";
		} else {
			merged = null;
			deck = original;
			note = `Recording stopped. Timings could not be prepared: ${res.error}`;
		}
	}

	function reset() {
		if (publishing || (blob && !audioPublished)) {
			note = "Publish or download the recording before resetting.";
			return;
		}

		stopCheck();
		cancelAnimationFrame(raf);
		dropClock();
		status = "idle";
		marks = [];
		elapsed = 0;
		blob = null;
		audioPublished = false;
		canDownload = false;
		merged = null;
		saveStatus = null;
		note = "";
		deck = original;
		cursor = 0;
	}

	/* Check playback */

	let checking = $state(false);
	let checkClock = null;
	let checkRaf = 0;

	const checkSrc = $derived(
		mode === "record" && blob ? blob : activeAudio ? AUDIO_BASE + activeAudio : null
	);
	const canCheck = $derived(!!checkSrc && (status === "idle" || status === "stopped"));

	function checkTick() {
		if (!checking) return;
		const t = checkClock.now();
		elapsed = t;

		let k = 0;
		for (let i = 0; i < times.length; i++) {
			if (typeof times[i] === "number" && times[i] <= t) k = i;
		}
		if (k !== cursor) cursor = k;
		checkRaf = requestAnimationFrame(checkTick);
	}

	async function startCheck() {
		if (checking || !canCheck) return;

		const from = times[cursor] ?? 0;
		checkClock = createAudioClock(checkSrc);
		checkClock.onEnded(stopCheck);

		try {
			await checkClock.start();
		} catch (err) {
			checkClock.destroy();
			checkClock = null;
			note = `${err?.message ?? err}`;
			return;
		}

		checkClock.seek(from);
		checking = true;
		checkTick();
	}

	function stopCheck() {
		cancelAnimationFrame(checkRaf);
		checkClock?.reset();
		checkClock?.destroy();
		checkClock = null;
		checking = false;
	}

	function jumpTo(k) {
		cursor = k;
		checkClock?.seek(times[k] ?? 0);
	}

	/* Output */

	function downloadAudio() {
		if (!blob) return;
		downloadFile(blob, `${slug}.webm`);
	}

	function downloadDeck() {
		if (merged) {
			downloadFile(JSON.stringify(merged, null, 2), `${slug}.json`, "application/json");
		}
	}

	// Publish the recording independently of deck timing completion or saving.
	async function publishRecording() {
		if (!blob || audioPublished || publishing || mode !== "record") return;
		if (status !== "stopped" && status !== "idle") return;

		stopCheck();
		publishing = true;
		note = "Publishing recording…";

		try {
			const out = await publishAudio(slug, blob);
			audioPublished = true;
			activeAudio = out.audio;
			mode = "sync";
			note = "Recording published successfully.";
		} catch (err) {
			console.error(err);
			note = `Recording not published — ${err?.message ?? err}`;
		} finally {
			publishing = false;
		}
	}

	// Save timings independently of audio publication.
	async function saveTimings() {
		if (!merged || busy || status !== "stopped") return;

		stopCheck();
		saveStatus = "saving";
		note = "Saving deck and timings…";

		try {
			const saved = await saveDeck(slug, merged);
			original = saved;
			deck = saved;
			merged = null;
			marks = [];
			cursor = 0;
			dropClock();
			status = "idle";
			saveStatus = "saved";
			note = "Deck timings saved successfully.";
		} catch (err) {
			console.error(err);
			saveStatus = "error";
			note = `Deck not saved — ${err?.message ?? err}`;
		}
	}

	/* Marking */

	function rewind() {
		if (mode === "sync") {
			clock?.seek(marks[cursor] ?? 0);
			elapsed = clock?.now() ?? elapsed;
		}
	}

	function mark() {
		if (cursor >= last) {
			stop();
			return;
		}
		marks = [...marks, Math.round(clock.now() * 1000) / 1000];
		cursor += 1;
	}

	function undo() {
		if (cursor <= 0) return;
		marks = marks.slice(0, cursor);
		cursor -= 1;
		rewind();
	}

	function goBack(k) {
		if (k < 1 || k > cursor) return;
		marks = marks.slice(0, k);
		cursor = k - 1;
		rewind();
	}

	function onPick(k) {
		if (checking) {
			jumpTo(k);
			return;
		}
		if (status === "recording") {
			if (k === cursor + 1) mark();
			else goBack(k);
			return;
		}
		if (status === "idle" || status === "stopped") cursor = k;
	}

	/* Keyboard */

	function onKey(e) {
		const tag = e.target?.tagName;
		if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
		if (!list.length) return;

		const down = e.key === "ArrowDown";
		const up = e.key === "ArrowUp";
		const enter = e.key === "Enter";

		if (checking) {
			if (!down && !up) return;
			e.preventDefault();
			if (e.repeat) return;
			jumpTo(down ? Math.min(cursor + 1, last) : Math.max(cursor - 1, 0));
			return;
		}

		if (status === "recording") {
			if (!down && !up && !enter) return;
			e.preventDefault();
			if (e.repeat) return;
			if (up) undo();
			else mark();
			return;
		}

		if (status === "paused" || status === "starting") {
			if (down || up || enter) e.preventDefault();
			return;
		}

		if (!down && !up) return;
		e.preventDefault();
		cursor = down ? Math.min(cursor + 1, last) : Math.max(cursor - 1, 0);
	}

	function onBeforeUnload(e) {
		if (status === "recording" || status === "paused" || merged || (blob && !audioPublished)) {
			e.preventDefault();
			e.returnValue = "";
		}
	}

	onDestroy(() => {
		stopCheck();
		cancelAnimationFrame(raf);
		dropClock();
	});
</script>

<svelte:window onkeydown={onKey} onbeforeunload={onBeforeUnload} />

<div class="page">
	{#if message}
		<p class="message">{message}</p>
	{:else}
		<div class="head" style={`top:${stickyTop}px`}>
			<TimingsHeader
				{item}
				canDeck={!!merged}
				canSave={!!merged && !busy && status === "stopped"}
				onDownloadDeck={downloadDeck}
				onSaveDeck={saveTimings}
			/>

			<div class="body">
				<RecordBar
					{mode}
					{status}
					deckAudio={activeAudio}
					{canCheck}
					{checking}
					{elapsed}
					marked={marks.length}
					total={list.length}
					{lastMark}
					{note}
					{canDownload}
					{saveStatus}
					canPublish={!!blob && !audioPublished && !publishing && mode === "record" && (status === "stopped" || status === "idle")}
					{publishing}
					onPublish={publishRecording}
					onStart={start}
					onPause={pause}
					onResume={resume}
					onStop={stop}
					onReset={reset}
					onDownload={downloadAudio}
					onCheck={startCheck}
					onStopCheck={stopCheck}
				/>
			</div>
		</div>

		<div class="body">
			<TimingsList {deck} {list} {cursor} {marks} {onPick} />
		</div>
	{/if}
</div>

<style>
	.page { width:100%; color:aliceblue; font-family:system-ui,sans-serif; }
	.head { position:sticky; z-index:40; background:#0f1a33; padding-bottom:2px; }
	.body { max-width:1000px; margin:0 auto; padding:0 1rem; box-sizing:border-box; }
	.message { max-width:800px; margin:40px auto; padding:12px; background:#eee; color:#222; border-radius:5px; }
</style>
