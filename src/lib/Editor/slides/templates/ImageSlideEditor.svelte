<script>
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";
	import { LayoutType } from "$lib/taleem-player/enums/LayoutType.js";

	export let slide;
	export let runningTime;

	$: imageItem = slide.data.find(item => item.name === ContentType.IMAGE);
	$: isSvg = imageItem?.content?.toLowerCase().endsWith(".svg");

	function updateShowAt(event) {
		imageItem.showAt = Number(event.target.value);
		slide.data = [...slide.data];
	}

	function setShowAt() {
		imageItem.showAt = runningTime;
		slide.data = [...slide.data];
	}

	function useImage(slug) {
		imageItem.content = slug;
		slide.data = [...slide.data];
	}

	function updateLayout(event) {
		imageItem.layout = event.target.value;
		slide.data = [...slide.data];
	}
</script>

{#if imageItem}
	<div class="field-editor">
		<div class="toolbar">
			<strong>Image</strong>
			<div class="controls">
				<label>
					Layout
					<select value={imageItem.layout ?? LayoutType.COVER} on:change={updateLayout}>
						<option value={LayoutType.COVER}>Cover</option>
						<option value={LayoutType.CONTAIN}>Fit</option>
					</select>
				</label>
				<div class="showat">
					<span>Show</span>
					<input type="number" step="0.1" min="0" value={imageItem.showAt ?? 0} on:input={updateShowAt}/>
					<button type="button" on:click={setShowAt} title="Use Current Time">⏱</button>
				</div>
			</div>
		</div>
		<div class="image-picker-row">
			<ImagePicker value={imageItem.content} onUse={useImage}/>
			{#if isSvg}
				<a class="edit-svg" href={`/super/edit/svg?slug=${encodeURIComponent(imageItem.content)}`} target="_blank" rel="noopener noreferrer">✏ Edit SVG ↗</a>
			{/if}
		</div>
	</div>
{/if}

<style>
	.field-editor{margin-bottom:12px}
	.toolbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
	.toolbar strong,.showat{color:var(--theme-text)}
	.controls{display:flex;align-items:center;gap:14px}
	.controls label{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--theme-text)}
	.controls select{padding:3px 8px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
	.showat{display:flex;align-items:center;gap:4px;font-size:12px}
	.showat input{width:76px;min-width:76px;padding:2px 4px;text-align:right;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
	.showat button{padding:2px 6px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
	.image-picker-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
	.edit-svg{white-space:nowrap;font-size:12px;color:#72b7ff;text-decoration:none;border:1px solid var(--theme-border);border-radius:4px;padding:5px 9px}
	.edit-svg:hover{background:var(--theme-panel);text-decoration:underline}
</style>