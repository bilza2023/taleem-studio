
<script>
	import EditableField from "../components/EditableField.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	// Keep exactly one item for each column.
	$: if (slide?.data) {
		const left = slide.data.find(item => item.name === ContentType.LEFT);
		const right = slide.data.find(item => item.name === ContentType.RIGHT);

		if (slide.data.filter(item => item.name === ContentType.LEFT).length !== 1 ||
			slide.data.filter(item => item.name === ContentType.RIGHT).length !== 1) {
			slide.data = [
				...slide.data.filter(item => item.name !== ContentType.LEFT && item.name !== ContentType.RIGHT),
				left || { name: ContentType.LEFT, content: "", showAt: slide.start ?? runningTime ?? 0 },
				right || { name: ContentType.RIGHT, content: "", showAt: slide.start ?? runningTime ?? 0 }
			];
		}
	}

	$: leftItem = slide?.data?.find(item => item.name === ContentType.LEFT);
	$: rightItem = slide?.data?.find(item => item.name === ContentType.RIGHT);
</script>

<div class="columns">
	<div class="column">
		<h4>Left</h4>
		<EditableField label="Left" object={leftItem} property="content" multiline={true} {runningTime}/>
	</div>

	<div class="column">
		<h4>Right</h4>
		<EditableField label="Right" object={rightItem} property="content" multiline={true} {runningTime}/>
	</div>
</div>

<style>
	.columns{display:flex;gap:20px}
	.column{flex:1;min-width:0}
	.column h4{margin:0 0 10px;color:var(--theme-text)}
</style>
