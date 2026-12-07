
<script>
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	$: progressItem = slide.data.find(item => item.name === ContentType.PROGRESS);

	function update(property, value) {
		progressItem.content[property] = value;
		slide.data = [...slide.data];
	}

	function setShowAt() {
		progressItem.showAt = runningTime;
		slide.data = [...slide.data];
	}
</script>

{#if progressItem}
	<div class="editor">
		<label>Label
			<input value={progressItem.content.label ?? ""} on:input={e => update("label", e.target.value)}/>
		</label>
		<label>Value ({progressItem.content.value ?? 0}%)
			<input type="number" min="0" max="100" step="1" value={progressItem.content.value ?? 0} on:input={e => update("value", Number(e.target.value))}/>
		</label>
		<div class="timing">
			<label>Show at
				<input type="number" min="0" step="0.1" value={progressItem.showAt ?? 0} on:input={e => { progressItem.showAt = Number(e.target.value); slide.data = [...slide.data]; }}/>
			</label>
			<button type="button" on:click={setShowAt}>Use Current Time ⏱</button>
		</div>
	</div>
{/if}

<style>
	.editor{display:flex;flex-direction:column;gap:10px}.editor label,.timing label{display:flex;flex-direction:column;gap:4px;color:var(--theme-text);font-size:13px}.editor input{width:100%;box-sizing:border-box;padding:7px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}.timing{display:flex;align-items:end;gap:10px}.timing label{flex:1}.timing button{padding:7px 10px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text);cursor:pointer}
</style>