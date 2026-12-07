
<script>
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;

	function addItem() {
		slide.data = [...slide.data, {
			name: ContentType.ITEM,
			content: { icon: "💡", text: "" },
			showAt: 0
		}];
	}

	function deleteItem(item) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter(entry => entry !== item);
	}
</script>

<div class="columns">
	<label>Columns</label>
	<input type="number" min="1" step="1" bind:value={slide.columns}/>
</div>

{#each slide.data as item, i}
	<fieldset>
		<legend>Item {i + 1}</legend>

		<div class="item-fields">
			<label>Icon</label>
			<input bind:value={item.content.icon} placeholder="💡"/>
		</div>

		<div class="item-fields">
			<label>Text</label>
			<input bind:value={item.content.text} placeholder="Item text"/>
		</div>

		<div class="item-fields">
			<label>Show At</label>
			<input type="number" min="0" step="0.1" bind:value={item.showAt}/>
		</div>

		<button type="button" on:click={() => deleteItem(item)} disabled={slide.data.length <= 1}>✖ Delete</button>
	</fieldset>
{/each}

<button type="button" on:click={addItem}>+ Add Item</button>

<style>
	.columns,.item-fields { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
	.columns label,.item-fields label { width:75px; color:var(--theme-text); }
	input { min-width:0; padding:7px; color:var(--theme-text); background:var(--theme-panel); border:1px solid var(--theme-border); border-radius:5px; }
	.item-fields input { flex:1; }
	fieldset { margin-bottom:12px; padding:12px; border:1px solid var(--theme-border); border-radius:8px; background:var(--theme-panel); }
	legend { color:var(--theme-text); font-weight:600; }
	button { cursor:pointer; }
</style>
