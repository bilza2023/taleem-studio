
<script>
	import ImagePicker from "../components/ImagePicker.svelte";

	export let slide;
	export let runningTime;

	$: imageItem = slide.data.find(item => item.name === "image");

	function useImage(slug) {
		if (!imageItem) return;
		imageItem.content = slug;
		slide.data = [...slide.data];
	}

	function setShowAt() {
		if (!imageItem) return;
		imageItem.showAt = runningTime;
		slide.data = [...slide.data];
	}
</script>

{#if imageItem}
	<div class="field-editor">
		<div class="toolbar">
			<strong>Cover Image</strong>
			<div class="showat">
				<label>Show</label>
				<input type="number" min="0" step="0.1" bind:value={imageItem.showAt}/>
				<button type="button" on:click={setShowAt} title="Use Current Time">⏱</button>
			</div>
		</div>
		<ImagePicker value={imageItem.content} onUse={useImage}/>
	</div>
{:else}
	<p>Image item is missing from this slide.</p>
{/if}

<style>
	.field-editor { margin-bottom:12px; }
	.toolbar { display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; }
	.toolbar strong,.showat { color:var(--theme-text); }
	.showat { display:flex; align-items:center; gap:6px; font-size:12px; }
	.showat input { width:76px; padding:3px 5px; text-align:right; color:var(--theme-text); background:var(--theme-panel); border:1px solid var(--theme-border); border-radius:4px; }
	.showat button { cursor:pointer; }
</style>
