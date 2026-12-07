<script>
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	function addItem() {
		slide.data = [...slide.data, {
			name: ContentType.ITEM,
			content: { image: "", caption: "" },
			showAt: runningTime
		}];
	}

	function deleteItem(item) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter(x => x !== item);
	}

	function updateCaption(item, value) {
		item.content.caption = value;
		slide.data = [...slide.data];
	}

	function updateShowAt(item, event) {
		item.showAt = Number(event.target.value);
		slide.data = [...slide.data];
	}

	function setShowAt(item) {
		item.showAt = runningTime;
		slide.data = [...slide.data];
	}

	function useImage(item, slug) {
		item.content.image = slug;
		slide.data = [...slide.data];
	}

	function updateColumns(event) {
		slide.columns = Math.max(1, Number(event.target.value) || 1);
	}
</script>

<div class="image-grid-editor">
	<div class="settings">
		<label>
			Columns
			<input type="number" min="1" max="8" step="1" value={slide.columns ?? 3} on:input={updateColumns}/>
		</label>
		<span>{slide.data.length} images</span>
	</div>

	{#each slide.data as item, i}
		<div class="item">
			<div class="item-header">
				<strong>Image {i + 1}</strong>
				<div class="timing">
					<span>Show</span>
					<input type="number" min="0" step="0.1" value={item.showAt ?? 0} on:input={e => updateShowAt(item, e)}/>
					<button type="button" title="Use Current Time" on:click={() => setShowAt(item)}>⏱</button>
					<button type="button" title="Delete image" disabled={slide.data.length <= 1} on:click={() => deleteItem(item)}>✖</button>
				</div>
			</div>

			<ImagePicker value={item.content.image} onUse={slug => useImage(item, slug)}/>

			<label class="caption">
				Caption
				<input value={item.content.caption ?? ""} on:input={e => updateCaption(item, e.target.value)}/>
			</label>
		</div>
	{/each}

	<button type="button" class="add-button" on:click={addItem}>+ Add Image</button>
</div>

<style>
	.image-grid-editor{display:flex;flex-direction:column;gap:12px}.settings,.item-header{display:flex;align-items:center;justify-content:space-between;gap:10px}.settings{color:var(--theme-text);font-size:13px}.settings label,.caption{display:flex;align-items:center;gap:8px}.settings input{width:60px;padding:5px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}.settings span{opacity:.65}.item{padding:10px;border:1px solid var(--theme-border);border-radius:4px}.item-header{margin-bottom:10px;color:var(--theme-text)}.timing{display:flex;align-items:center;gap:5px;font-size:12px}.timing input{width:65px;padding:4px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}.caption{margin-top:10px;color:var(--theme-text);font-size:13px}.caption input{flex:1;min-width:0;padding:6px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}button{padding:5px 8px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}button:disabled{opacity:.4;cursor:not-allowed}.add-button{align-self:flex-start}
</style>