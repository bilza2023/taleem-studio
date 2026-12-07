
<script>
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;

	const lineTypes = [ContentType.HEADING, ContentType.MATH];
	const sidePanelTypes = [ContentType.TEXT, ContentType.MATH, ContentType.IMAGE];

	let spOpen = new Set();

	function toggleSp(line) {
		const next = new Set(spOpen);
		if (next.has(line)) next.delete(line);
		else next.add(line);
		spOpen = next;
	}

	function addLine(name) {
		slide.data = [...slide.data, {
			name,
			content: "",
			showAt: 0,
			spItems: []
		}];
	}

	function deleteLine(line) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter(item => item !== line);
	}

	function addSpItem(line, name) {
		line.spItems = [...(line.spItems ?? []), { name, content: "" }];
		slide.data = [...slide.data];
	}

	function deleteSpItem(line, item) {
		line.spItems = line.spItems.filter(entry => entry !== item);
		slide.data = [...slide.data];
	}
</script>

{#each slide.data as line, i}
	<fieldset>
		<legend>Line {i + 1}</legend>

		<div class="line-toolbar">
			<select bind:value={line.name}>
				{#each lineTypes as type}
					<option value={type}>{type}</option>
				{/each}
			</select>
			<label>Show At <input type="number" min="0" step="0.1" bind:value={line.showAt}/></label>
		</div>

		<textarea bind:value={line.content} placeholder="Line content"></textarea>

		<div class="side-heading">
			<button type="button" on:click={() => toggleSp(line)}>{spOpen.has(line) ? "▾" : "▸"}</button>
			<strong>Side Panel ({line.spItems?.length ?? 0})</strong>
		</div>

		{#if spOpen.has(line)}
			{#each line.spItems ?? [] as item}
				<div class="side-item">
					<select bind:value={item.name}>
						{#each sidePanelTypes as type}
							<option value={type}>{type}</option>
						{/each}
					</select>
					<input bind:value={item.content} placeholder="Content"/>
					<button type="button" on:click={() => deleteSpItem(line, item)}>✖</button>
				</div>
			{/each}

			<div class="side-actions">
				{#each sidePanelTypes as type}
					<button type="button" on:click={() => addSpItem(line, type)}>+ {type}</button>
				{/each}
			</div>
		{/if}

		<button type="button" class="delete" on:click={() => deleteLine(line)} disabled={slide.data.length <= 1}>Delete Line</button>
	</fieldset>
{/each}

<div class="add-lines">
	<button type="button" on:click={() => addLine(ContentType.HEADING)}>+ Heading</button>
	<button type="button" on:click={() => addLine(ContentType.MATH)}>+ Math</button>
</div>

<style>
	fieldset { margin-bottom:16px; padding:12px; border:1px solid var(--theme-border); border-radius:8px; background:var(--theme-panel); }
	legend { color:var(--theme-text); font-weight:600; }
	.line-toolbar,.side-item,.side-heading,.side-actions,.add-lines { display:flex; align-items:center; gap:8px; margin-bottom:10px; }
	select,input,textarea { box-sizing:border-box; min-width:0; padding:7px; color:var(--theme-text); background:var(--theme-panel); border:1px solid var(--theme-border); border-radius:5px; }
	.line-toolbar select { flex:1; }
	textarea { width:100%; min-height:65px; resize:vertical; }
	.side-item input { flex:1; }
	.side-heading strong { color:var(--theme-text); }
	button { cursor:pointer; }
	.delete { margin-top:8px; }
</style>
