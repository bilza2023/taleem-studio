
<script>
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";
	import { EqLineType } from "$lib/taleem-player/enums/EqLineType.js";

	export let slide;

	const lineTypes = [EqLineType.HEADING, EqLineType.TEXT, EqLineType.MATH];
	const sidePanelTypes = [ContentType.TEXT, ContentType.MATH, ContentType.IMAGE];

	let spOpen = new Set();

	function toggleSp(line) {
		const next = new Set(spOpen);
		if (next.has(line)) next.delete(line);
		else next.add(line);
		spOpen = next;
	}

	function refresh() {
		slide.data = [...slide.data];
	}

	function addLine(name) {
		slide.data = [...(slide.data ?? []), {
			name,
			content: "",
			showAt: slide.start ?? 0,
			spItems: []
		}];
	}

	function deleteLine(line) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter(item => item !== line);
	}

	function addSpItem(line, name) {
		line.spItems = [...(line.spItems ?? []), { name, content: "" }];
		refresh();
	}

	function deleteSpItem(line, item) {
		line.spItems = (line.spItems ?? []).filter(entry => entry !== item);
		refresh();
	}

	function useSidePanelImage(line, item, slug) {
		item.content = slug;
		refresh();
	}
</script>

<div class="eq-editor">
	{#each slide.data as line, i}
		<fieldset>
			<legend>Line {i + 1}</legend>

			<div class="line-toolbar">
				<select bind:value={line.name}>
					{#each lineTypes as type}
						<option value={type}>{type}</option>
					{/each}
				</select>

				<label>
					Show At
					<input class="time" type="number" min="0" step="0.1" bind:value={line.showAt}/>
				</label>
			</div>

			<textarea bind:value={line.content} placeholder="Line content" rows="2"></textarea>

			<div class="side-heading">
				<button type="button" on:click={() => toggleSp(line)}>
					{spOpen.has(line) ? "▾" : "▸"}
				</button>
				<strong>Side Panel ({line.spItems?.length ?? 0})</strong>
			</div>

			{#if spOpen.has(line)}
				<div class="side-items">
					{#each line.spItems ?? [] as item}
						<div class="side-item">
							<div class="side-item-toolbar">
								<select bind:value={item.name}>
									{#each sidePanelTypes as type}
										<option value={type}>{type}</option>
									{/each}
								</select>

								<button class="remove" type="button"
									on:click={() => deleteSpItem(line, item)}>✖</button>
							</div>

							{#if item.name === ContentType.IMAGE}
								<ImagePicker
									value={item.content}
									onUse={(slug) => useSidePanelImage(line, item, slug)}
								/>
							{:else}
								<input class="side-content"
									bind:value={item.content}
									placeholder="Enter {item.name} content"/>
							{/if}
						</div>
					{/each}
				</div>

				<div class="side-actions">
					{#each sidePanelTypes as type}
						<button type="button" on:click={() => addSpItem(line, type)}>
							+ {type}
						</button>
					{/each}
				</div>
			{/if}

			<button type="button" class="delete"
				on:click={() => deleteLine(line)}
				disabled={slide.data.length <= 1}>
				Delete Line
			</button>
		</fieldset>
	{/each}

	<div class="add-lines">
		<button type="button" on:click={() => addLine(EqLineType.HEADING)}>+ Heading</button>
		<button type="button" on:click={() => addLine(EqLineType.TEXT)}>+ Text</button>
		<button type="button" on:click={() => addLine(EqLineType.MATH)}>+ Math</button>
	</div>
</div>

<style>
	.eq-editor{display:flex;flex-direction:column;gap:6px}
	fieldset{margin:0;padding:6px 9px;border:1px solid var(--theme-border);border-radius:6px;background:var(--theme-panel)}
	legend{padding:0 4px;color:var(--theme-text);font-size:12px;font-weight:600}
	.line-toolbar{display:flex;align-items:center;gap:8px;margin-bottom:5px}
	.line-toolbar select{flex:1;min-width:0}
	.line-toolbar label{display:flex;align-items:center;gap:5px;color:var(--theme-text);font-size:11px;white-space:nowrap}
	.time{width:85px!important}
	select,input,textarea{box-sizing:border-box;min-width:0;padding:5px 7px;color:#e2e8f0;background:#0d192e;border:1px solid #2b4264;border-radius:4px;font:inherit}
	textarea{width:100%;min-height:36px;resize:vertical;font-family:monospace;font-size:12px}
	.side-heading{display:flex;align-items:center;gap:5px;margin:5px 0;color:var(--theme-text);font-size:12px}
	.side-heading button{padding:2px 6px}
	.side-items{display:flex;flex-direction:column;gap:5px}
	.side-item{padding:5px 7px;border:1px solid var(--theme-border);border-radius:5px;background:rgba(20,35,57,.45)}
	.side-item-toolbar{display:flex;align-items:center;gap:5px;margin-bottom:5px}
	.side-item-toolbar select{flex:1;max-width:130px}
	.side-content{width:100%}
	.side-actions,.add-lines{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:5px}
	button{padding:3px 7px;cursor:pointer;border:1px solid var(--theme-border);border-radius:3px;background:var(--theme-panel);color:var(--theme-text);font-size:11px}
	button:disabled{opacity:.35;cursor:not-allowed}
	.remove{color:#fca5a5}
	.delete{margin-top:5px}
</style>
