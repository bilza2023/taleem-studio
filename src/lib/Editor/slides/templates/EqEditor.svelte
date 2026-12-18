
<script>
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";
	import { EqLineType } from "$lib/taleem-player/enums/EqLineType.js";
import EqJsonPaste from "../components/EqJsonPaste.svelte";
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

	function addLine(name, index = slide.data.length) {
		const lines = [...(slide.data ?? [])];
		lines.splice(index, 0, {
			name,
			content: "",
			showAt: slide.start ?? 0,
			spItems: []
		});
		slide.data = lines;
	}

	function moveLine(index, direction) {
		const lines = [...slide.data];
		const target = index + direction;
		if (target < 0 || target >= lines.length) return;
		[lines[index], lines[target]] = [lines[target], lines[index]];
		slide.data = lines;
	}

	function deleteLine(line) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter(item => item !== line);
		const next = new Set(spOpen);
		next.delete(line);
		spOpen = next;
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
    <EqJsonPaste {slide}/>
	{#each slide.data ?? [] as line, i}
		<section class:alternate={i % 2 === 1} class="eq-line">
			<div class="line-header">
				<div class="line-title">
					<span class="line-number">{String(i + 1).padStart(2, "0")}</span>
					<select class="line-type" bind:value={line.name}>
						{#each lineTypes as type}
							<option value={type}>{type}</option>
						{/each}
					</select>
				</div>

				<div class="line-actions">
					<button type="button" title="Move up" on:click={() => moveLine(i, -1)} disabled={i === 0}>↑</button>
					<button type="button" title="Move down" on:click={() => moveLine(i, 1)} disabled={i === slide.data.length - 1}>↓</button>
					<button type="button" class="insert" title="Insert before" on:click={() => addLine(line.name, i)}>+ Before</button>
					<button type="button" class="insert" title="Insert after" on:click={() => addLine(line.name, i + 1)}>+ After</button>
					<button type="button" class="remove" title="Delete line" on:click={() => deleteLine(line)} disabled={slide.data.length <= 1}>✕</button>
				</div>
			</div>

			<div class="line-content">
				<textarea bind:value={line.content} placeholder="Enter equation or line content..." rows="2"></textarea>
			</div>

			<div class="line-footer">
				<div class="side-heading">
					<button type="button" class="toggle" on:click={() => toggleSp(line)}>
						{spOpen.has(line) ? "▾" : "▸"}
					</button>
					<button type="button" class="side-label" on:click={() => toggleSp(line)}>
						Side Panel
						<span>{line.spItems?.length ?? 0}</span>
					</button>
				</div>

				<label class="show-at">
					Show at
					<input class="time" type="number" min="0" step="0.1" bind:value={line.showAt}/>
				</label>
			</div>

			{#if spOpen.has(line)}
				<div class="side-panel">
					{#each line.spItems ?? [] as item}
						<div class="side-item">
							<select class="side-type" bind:value={item.name}>
								{#each sidePanelTypes as type}
									<option value={type}>{type}</option>
								{/each}
							</select>

							{#if item.name === ContentType.IMAGE}
								<div class="side-image">
									<ImagePicker value={item.content} onUse={(slug) => useSidePanelImage(line, item, slug)}/>
								</div>
							{:else}
								<input class="side-content" bind:value={item.content} placeholder="Enter content..."/>
							{/if}

							<button class="remove" type="button" title="Remove item" on:click={() => deleteSpItem(line, item)}>✕</button>
						</div>
					{/each}

					<div class="side-actions">
						{#each sidePanelTypes as type}
							<button type="button" on:click={() => addSpItem(line, type)}>+ {type}</button>
						{/each}
					</div>
				</div>
			{/if}
		</section>
	{/each}

	<div class="add-lines">
		<strong>Add line:</strong>
		{#each lineTypes as type}
			<button type="button" on:click={() => addLine(type)}>+ {type}</button>
		{/each}
	</div>
</div>

<style>
	.eq-editor{display:flex;flex-direction:column;gap:8px}
	.eq-line{padding:8px 10px;border:1px solid #304766;border-left:3px solid #4776a5;border-radius:6px;background:#14243b;display:flex;flex-direction:column;gap:6px}
	.eq-line.alternate{background:#192b44;border-left-color:#6591b8}
	.line-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
	.line-title{display:flex;align-items:center;gap:8px}
	.line-number{font-size:12px;font-weight:700;color:#8ebbea;letter-spacing:.5px}
	.line-type{width:auto;max-width:115px;font-size:11px;font-weight:600}
	.line-actions{display:flex;align-items:center;gap:4px}
	.line-actions button{min-width:27px}
	.line-actions .insert{color:#a8d5ff;border-color:#365c82}
	.line-content textarea{width:100%;min-height:38px;resize:vertical;font-family:monospace;font-size:13px;line-height:1.5}
	.line-footer{display:flex;align-items:center;justify-content:space-between;gap:8px}
	.side-heading{display:flex;align-items:center;gap:3px}
	.side-label{border:0;background:transparent;font-weight:600;color:#a9c9e8}
	.side-label span{margin-left:3px;color:#7f9dbb}
	.toggle{padding:2px 5px}
	.show-at{display:flex;align-items:center;gap:6px;font-size:11px;color:#a9bdd3;white-space:nowrap}
	.time{width:65px!important}
	.side-panel{display:flex;flex-direction:column;gap:5px;padding:8px;background:#203956;border:1px solid #395b7d;border-radius:5px}
	.side-item{display:flex;align-items:center;gap:6px;padding:4px 5px;background:#142943;border:1px solid #304b69;border-radius:4px;flex-wrap:wrap}
	.side-type{width:78px;font-size:11px;flex-shrink:0}
	.side-content{flex:1;width:100%;min-width:100px}
	.side-image{flex:1;min-width:150px}
	.side-actions,.add-lines{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
	.side-actions{padding-top:3px}
	.add-lines{padding:9px;background:#1b304a;border:1px dashed #476484;border-radius:5px;color:#c4d7e9;font-size:12px}
	select,input,textarea{box-sizing:border-box;min-width:0;padding:5px 7px;color:#e2e8f0;background:#0d192e;border:1px solid #385474;border-radius:4px;font:inherit}
	button{padding:4px 7px;cursor:pointer;border:1px solid #405b78;border-radius:4px;background:#243c59;color:#dbeafe;font-size:11px}
	button:hover:not(:disabled){background:#345575}
	button:disabled{opacity:.3;cursor:not-allowed}
	.remove{color:#fca5a5;border-color:#784b54;background:#402b3a}
	.side-item .remove{margin-left:auto}
	.side-actions button{background:#294765}
	.add-lines strong{margin-right:5px}
</style>
