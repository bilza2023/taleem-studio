
<script>
	// src/lib/Editor/Editor.svelte
	// Content only: add / edit / sort / delete slides, background and audio.
	// No audio player or timing controls — those belong to their respective workflows.
	
	import  Nav from "./Nav.svelte";
	import  Slides from "./slides/Slides.svelte";
	import  Settings from "./Settings.svelte";
	import { slideFactory } from "./js/slideFactory.js";
	import { normalizeDeck } from "./js/normalizeDeck.js";
	import { validateDeck } from "$lib/taleem-player";
	import { DeckVersion } from "$lib/taleem-player";

	export let deck = { slides: [] };
	export let onExport;

let collapsed = Object.fromEntries(
    (deck.slides ?? []).map((_, i) => [i, true])
);
let currentSlideIndex;
let allCollapsed = true;

function toggleCollapseAll() {
	allCollapsed = !allCollapsed;
	collapsed = Object.fromEntries(
		deck.slides.map((_, i) => [i, allCollapsed])
	);
}

function addSlide(type) {
	const fn = slideFactory[type];
	if (!fn) return;

	const slides = deck.slides ?? [];
	const insertAt = slides.length
		? (currentSlideIndex ?? slides.length - 1) + 1
		: 0;

	const prev = slides[insertAt - 1];

	// Placeholder times — the timings workflow sets real ones.
	const newSlide = {
		...fn(),
		start: prev ? prev.end : 0,
		end: prev ? prev.end : 0
	};

	const arr = [...slides];
	arr.splice(insertAt, 0, newSlide);
	deck.slides = arr;

	const map = {};
	arr.forEach((_, idx) => {
		if (idx < insertAt) map[idx] = collapsed[idx] || false;
		else if (idx === insertAt) map[idx] = false;
		else map[idx] = collapsed[idx - 1] || false;
	});

	collapsed = map;
	currentSlideIndex = insertAt;
}

// Content/schema validation only. Timings are handled separately.
function preparePresentation() {
    const presentation = normalizeDeck({
        ...deck,
        version: deck?.version ?? DeckVersion.V3
    });

    const result = validateDeck(presentation);

    if (!result.success) {
        console.error("Deck validation failed:", result.errors);
        const error = result.errors?.[0];

        alert(
            "SCHEMA\n\n" +
            (error?.path?.length ? `${error.path.join(".")}\n` : "") +
            (error?.message ?? "Unknown validation error")
        );

        return null;
    }

    return result.data;
}

function handleDownload() {
		const presentation = preparePresentation();
		if (!presentation) return;

		const blob = new Blob(
			[JSON.stringify(presentation, null, 2)],
			{ type: "application/json" }
		);

		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");

		a.href = url;
		a.download = "deck.json";
		a.click();

		setTimeout(() => URL.revokeObjectURL(url), 1000);
}
let toast = "";
let toastType = "success";
let toastTimer;

function showToast(message, type = "success") {
    toast = message;
    toastType = type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast = "", 3000);
}
async function handleSave() {
    const presentation = preparePresentation();
    if (!presentation) return;

    try {
        await onExport(presentation);
        showToast("Presentation saved");
    } catch (err) {
        console.error(err);
        showToast(err.message || "Save failed", "error");
    }
}
</script>

<div class="editor">
	<Nav
		add={addSlide}
		onDownload={handleDownload}
		onSave={handleSave}
		onCollapseAll={toggleCollapseAll}
	/>

	<!-- Background + audio file name -->
	<div class="settings-bar">
<Settings
    bind:background={deck.background}
    audio={deck.audio}
    onUse={(filename) => (deck.audio = filename)}
    theme={deck.theme}
    onThemeChange={(value) => (deck.theme = value)}
/>
	</div>

	<Slides {deck} bind:collapsed bind:currentSlideIndex />

{#if toast}
    <div class:success={toastType === "success"} class:error={toastType === "error"} class="toast">
        {toast}
    </div>
{/if}

</div>

<style>
.toast {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 9999;
    padding: 12px 20px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    color: white;
    box-shadow: 0 5px 20px #0006;
    animation: toast-in .2s ease-out;
}
.toast.success { background: #166534; }
.toast.error { background: #991b1b; }

@keyframes toast-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}
	.editor {
		--editor-danger: #ef4444;
		--editor-surface: color-mix(in srgb, var(--theme-panel) 85%, white);
		--editor-surface-hover: color-mix(in srgb, var(--theme-border) 75%, var(--theme-accent));

		width: 100%;
		margin: 0 auto;
		padding: 12px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 10px;
		background: var(--theme-panel);
		color: var(--theme-text);
		font-family: system-ui, sans-serif;
	}

	.settings-bar {
		display: flex;
		align-items: center;
		width: 100%;
		gap: 10px;
		flex-wrap: wrap;
	}
</style>
