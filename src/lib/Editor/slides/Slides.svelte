
<script>
	// V3 slide list: select, collapse, move, delete. No timing logic.
	import { SlideType } from "$lib/taleem-player";
	import SlideHeader from "./components/SlideHeader.svelte";

	import TitleAndTextEditor from "./templates/TitleAndTextEditor.svelte";
	import BulletListEditor from "./templates/BulletListEditor.svelte";
	import TwoColumnTextEditor from "./templates/TwoColumnTextEditor.svelte";
	import QuoteEditor from "./templates/QuoteEditor.svelte";
	import ImageSlideEditor from "./templates/ImageSlideEditor.svelte";
	import ImageWithTextEditor from "./templates/ImageWithTextEditor.svelte";
	import ImageAndBulletsEditor from "./templates/ImageAndBulletsEditor.svelte";
	import TableEditor from "./templates/TableEditor.svelte";
	import BarChartEditor from "./templates/BarChartEditor.svelte";
	import ProgressBarEditor from "./templates/ProgressBarEditor.svelte";
	import IconGridEditor from "./templates/IconGridEditor.svelte";
	import ImageGridEditor from "./templates/ImageGridEditor.svelte";
	import EqEditor from "./templates/EqEditor.svelte";
	import NarrationSlideEditor from "./templates/NarrationSlideEditor.svelte";

	export let deck;
	export let collapsed = {};
	export let currentSlideIndex;

	$: slides = deck?.slides ?? [];

	$: if (slides.length && (currentSlideIndex == null || currentSlideIndex >= slides.length)) {
		currentSlideIndex = slides.length - 1;
	}

	const editors = {
		[SlideType.TitleAndText]: TitleAndTextEditor,
		[SlideType.BulletList]: BulletListEditor,
		[SlideType.TwoColumnText]: TwoColumnTextEditor,
		[SlideType.Quote]: QuoteEditor,
		[SlideType.ImageSlide]: ImageSlideEditor,
		[SlideType.ImageWithText]: ImageWithTextEditor,
		[SlideType.ImageAndBullets]: ImageAndBulletsEditor,
		[SlideType.Table]: TableEditor,
		[SlideType.BarChart]: BarChartEditor,
		[SlideType.ProgressBar]: ProgressBarEditor,
		[SlideType.IconGrid]: IconGridEditor,
		[SlideType.ImageGrid]: ImageGridEditor,
		[SlideType.Eq]: EqEditor,
		[SlideType.NarrationSlide]: NarrationSlideEditor
	};

	function selectSlide(i) {
		currentSlideIndex = i;
	}

	function toggleSlide(i) {
		collapsed = { ...collapsed, [i]: !collapsed[i] };
	}

	function moveUp(i) {
		if (i === 0) return;
		const arr = [...slides];
		[arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
		deck.slides = arr;
		if (currentSlideIndex === i) currentSlideIndex = i - 1;
		else if (currentSlideIndex === i - 1) currentSlideIndex = i;
	}

	function moveDown(i) {
		if (i >= slides.length - 1) return;
		const arr = [...slides];
		[arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
		deck.slides = arr;
		if (currentSlideIndex === i) currentSlideIndex = i + 1;
		else if (currentSlideIndex === i + 1) currentSlideIndex = i;
	}

	function deleteSlide(i) {
		const arr = [...slides];
		arr.splice(i, 1);
		deck.slides = arr;

		const nextCollapsed = {};
		arr.forEach((_, idx) => {
			const oldIndex = idx < i ? idx : idx + 1;
			nextCollapsed[idx] = collapsed[oldIndex] ?? false;
		});
		collapsed = nextCollapsed;

		if (currentSlideIndex > i) currentSlideIndex -= 1;
		else if (currentSlideIndex === i) currentSlideIndex = Math.min(i, arr.length - 1);
	}

	const idMap = new WeakMap();
	let idCounter = 0;

	function getSlideId(slide) {
		if (!idMap.has(slide)) idMap.set(slide, `slide-${idCounter++}`);
		return idMap.get(slide);
	}
</script>

{#if slides.length === 0}
	<p class="empty">No slides</p>
{/if}

{#each slides as slide, i (getSlideId(slide))}
	<div
		class="slide"
		class:selected={i === currentSlideIndex}
		on:click|capture={() => selectSlide(i)}
	>
		<SlideHeader
			{slide}
			index={i}
			collapsed={collapsed[i]}
			onToggle={() => toggleSlide(i)}
			onMoveUp={() => moveUp(i)}
			onMoveDown={() => moveDown(i)}
			onDelete={() => deleteSlide(i)}
		/>

		{#if !collapsed[i]}
			<div class="slide-body">
				{#if editors[slide.type]}
					<svelte:component this={editors[slide.type]} {slide} />
				{:else}
					<div class="fallback">Editor not implemented yet: {slide.type}</div>
				{/if}
			</div>
		{/if}
	</div>
{/each}

<style>
	.empty {
		color: var(--theme-text);
		opacity: 0.5;
	}

	.slide {
		border: 1px solid var(--theme-border);
		margin-bottom: 14px;
		border-radius: 8px;
		overflow: hidden;
		background: color-mix(in srgb, var(--theme-panel) 85%, black);
	}

	.slide.selected {
		border-color: #ef4444;
		border-width: 2px;
	}

	.slide-body {
		padding: 12px;
	}

	.fallback {
		color: var(--theme-text);
		opacity: 0.5;
		font-size: 13px;
	}
</style>
