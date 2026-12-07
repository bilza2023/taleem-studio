<script>
	import EditableField from "../components/EditableField.svelte";
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	const itemTypes = [
		{ value: ContentType.TITLE, label: "Title" },
		{ value: ContentType.HEADING, label: "Heading" },
		{ value: ContentType.PARA, label: "Paragraph" },
		{ value: ContentType.IMAGE, label: "Image" }
	];

	function addItem(type) {
		slide.data = [...slide.data, {
			name: type,
			content: "",
			showAt: runningTime
		}];
	}

	function deleteItem(item) {
		slide.data = slide.data.filter(x => x !== item);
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
		item.content = slug;
		slide.data = [...slide.data];
	}
</script>

<div class="narration-editor">
	<div class="toolbar">
		<strong>Narration Sequence</strong>
		<span>{slide.data.length} items</span>
	</div>

	{#each slide.data as item, i}
		<div class="item">
			<div class="item-header">
				<strong>{item.name} {i + 1}</strong>
				<div class="timing">
					<span>Show</span>
					<input type="number" min="0" step="0.1" value={item.showAt ?? 0} on:input={e => updateShowAt(item, e)}/>
					<button type="button" title="Use Current Time" on:click={() => setShowAt(item)}>⏱</button>
					<button type="button" title="Delete item" on:click={() => deleteItem(item)}>✖</button>
				</div>
			</div>

			{#if item.name === ContentType.IMAGE}
				<ImagePicker value={item.content} onUse={slug => useImage(item, slug)}/>
			{:else}
				<EditableField label={item.name} object={item} property="content" multiline={true} {runningTime}/>
			{/if}
		</div>
	{/each}

	<div class="add-item">
		{#each itemTypes as type}
			<button type="button" on:click={() => addItem(type.value)}>+ {type.label}</button>
		{/each}
	</div>
</div>

<style>
	.narration-editor{display:flex;flex-direction:column;gap:12px}.toolbar,.item-header{display:flex;align-items:center;justify-content:space-between;gap:8px}.toolbar{color:var(--theme-text)}.toolbar span{font-size:12px;opacity:.65}.item{padding:10px;border:1px solid var(--theme-border);border-radius:4px}.item-header{margin-bottom:10px;color:var(--theme-text);text-transform:capitalize}.timing{display:flex;align-items:center;gap:5px;font-size:12px}.timing input{width:65px;padding:4px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}button{padding:5px 8px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}.add-item{display:flex;flex-wrap:wrap;gap:7px}
</style>