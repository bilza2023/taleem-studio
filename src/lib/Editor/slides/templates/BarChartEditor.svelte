
<script>
	import EditableField from "../components/EditableField.svelte";
	import EditableNumber from "../components/EditableNumber.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	$: chartItem = slide.data.find(item => item.name === ContentType.CHART);
	$: bars = chartItem?.content ?? [];

	function updateBars(next) {
		chartItem.content = next;
		slide.data = [...slide.data];
	}

	function addBar() {
		updateBars([...bars, { label: "", value: 0 }]);
	}

	function deleteBar(index) {
		if (bars.length <= 1) return;
		updateBars(bars.filter((_, i) => i !== index));
	}
</script>

{#if chartItem}
	{#each bars as bar, i}
		<div class="bar-row">
			<div class="bar-label">
				<EditableField label={`Bar ${i + 1}`} object={bar} property="label" multiline={false} {runningTime}/>
			</div>
			<div class="bar-value">
				<EditableNumber label="Value" object={bar} property="value" min={0} step={1} {runningTime}/>
			</div>
			<button type="button" on:click={() => deleteBar(i)} disabled={bars.length <= 1}>✖</button>
		</div>
	{/each}
	<button type="button" on:click={addBar}>+ Add Bar</button>
{:else}
	<p>Chart data is missing from this slide.</p>
{/if}

<style>
	.bar-row { display:flex; gap:12px; align-items:flex-start; margin-bottom:12px; }
	.bar-label { flex:1; min-width:0; }
	.bar-value { width:110px; }
	button { cursor:pointer; }
</style>
