
<script>
	import EditableField from "../components/EditableField.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	$: leftItems = slide.data.filter(item => item.name === ContentType.LEFT);
	$: rightItems = slide.data.filter(item => item.name === ContentType.RIGHT);

	function addItem(type) {
		slide.data = [...slide.data, { name: type, content: "", showAt: runningTime }];
	}

	function deleteItem(type, index) {
		const items = slide.data.filter(item => item.name === type);
		if (items.length <= 1) return;
		const target = items[index];
		slide.data = slide.data.filter(item => item !== target);
	}
</script>

<div class="columns">
	<div class="column">
		<h4>Left</h4>
		{#each leftItems as item, i}
			<div class="item">
				<div class="field">
					<EditableField label={`Left ${i + 1}`} object={item} property="content" multiline={true} {runningTime}/>
				</div>
				<button type="button" on:click={() => deleteItem(ContentType.LEFT, i)}>✖</button>
			</div>
		{/each}
		<button type="button" on:click={() => addItem(ContentType.LEFT)}>+ Add Left</button>
	</div>

	<div class="column">
		<h4>Right</h4>
		{#each rightItems as item, i}
			<div class="item">
				<div class="field">
					<EditableField label={`Right ${i + 1}`} object={item} property="content" multiline={true} {runningTime}/>
				</div>
				<button type="button" on:click={() => deleteItem(ContentType.RIGHT, i)}>✖</button>
			</div>
		{/each}
		<button type="button" on:click={() => addItem(ContentType.RIGHT)}>+ Add Right</button>
	</div>
</div>

<style>
	.columns{display:flex;gap:20px}.column{flex:1;min-width:0}.column h4{margin:0 0 10px;color:var(--theme-text)}.item{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px}.field{flex:1;min-width:0}button{padding:4px 8px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
</style>