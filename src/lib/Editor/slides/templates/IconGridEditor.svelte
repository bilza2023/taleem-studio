
<script>
	import { ContentType } from "$lib/taleem-player/enums";
	import Icons from "$lib/Editor/assets/Icons.js";

	export let slide;

	const iconEntries = Object.entries(Icons)
		.map(([name, value]) => ({ name, value: String(value).trim() }))
		.filter(icon => icon.value);

	let activePicker = -1;
	let search = "";
	let customIcon = "";

	$: filteredIcons = iconEntries.filter(icon =>
		icon.name.toLowerCase().includes(search.toLowerCase()) ||
		icon.value.includes(search)
	);

	function addItem() {
		slide.data = [...slide.data, {
			name: ContentType.ITEM,
			content: { icon: "💡", text: "" },
			showAt: 0
		}];
	}

	function deleteItem(index) {
		if (slide.data.length <= 1) return;
		slide.data = slide.data.filter((_, i) => i !== index);
		if (activePicker === index) activePicker = -1;
	}

	function updateItem(index, patch) {
		slide.data = slide.data.map((item, i) =>
			i === index ? { ...item, ...patch } : item
		);
	}

	function updateContent(index, patch) {
		const item = slide.data[index];
		updateItem(index, { content: { ...item.content, ...patch } });
	}

	function openPicker(index) {
		activePicker = activePicker === index ? -1 : index;
		search = "";
		customIcon = slide.data[index].content.icon ?? "";
	}

	function selectIcon(index, value) {
		updateContent(index, { icon: value });
		customIcon = value;
		activePicker = -1;
	}

	function setCustomIcon(index, value) {
		customIcon = value;
		updateContent(index, { icon: value });
	}
</script>

<div class="editor">
	<div class="settings">
		<label>Columns</label>
		<input class="columns-input" type="number" min="1" max="12" step="1" bind:value={slide.columns}/>
	</div>

	{#each slide.data as item, i}
		<section class="item" >
			<button type="button" class="icon-button" title="Choose icon" on:click={() => openPicker(i)}>
				<span>{item.content.icon || "＋"}</span>
				<small>Change</small>
			</button>

			<div class="fields">
				<input class="text-input" value={item.content.text ?? ""}
					placeholder="Description"
					on:input={e => updateContent(i, { text: e.currentTarget.value })}/>

				<div class="timing">
					<label>Show at</label>
					<input type="number" min="0" step="0.1"
						value={item.showAt ?? 0}
						on:input={e => updateItem(i, { showAt: Number(e.currentTarget.value) })}/>
					<button type="button" class="delete"
						disabled={slide.data.length <= 1}
						on:click={() => deleteItem(i)}>✕</button>
				</div>
			</div>
		</section>

		{#if activePicker === i}
			<div class="picker">
				<div class="picker-header">
					<strong>Visual Vocabulary</strong>
					<button type="button" on:click={() => activePicker = -1}>✕</button>
				</div>

				<input class="search" type="search" bind:value={search}
					placeholder="Search icons by name or character..."/>

				<div class="icon-grid">
					{#each filteredIcons as icon}
						<button type="button" class="icon-option"
							title={icon.name}
							on:click={() => selectIcon(i, icon.value)}>
							<span>{icon.value}</span>
							<small>{icon.name}</small>
						</button>
					{/each}
				</div>

				{#if filteredIcons.length === 0}
					<p class="empty">No matching icons found.</p>
				{/if}

				<div class="custom">
					<strong>Custom UTF-8 icon</strong>
					<div class="custom-row">
						<input value={customIcon}
							placeholder="Paste emoji or Unicode character"
							on:input={e => setCustomIcon(i, e.currentTarget.value)}/>
						<span class="custom-preview">{customIcon}</span>
					</div>
					<small>Any emoji, symbol or Unicode character is accepted.</small>
					<button type="button" on:click={() => activePicker = -1}>Done</button>
				</div>
			</div>
		{/if}
	{/each}

	<button type="button" class="add-button" on:click={addItem}>+ Add Item</button>
</div>

<style>
	.editor{display:grid;gap:9px}
	.settings{display:flex;align-items:center;gap:12px;color:var(--theme-text);font-size:13px}
	input{box-sizing:border-box;background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:4px;padding:7px}
	input:focus{outline:none;border-color:#4776ad}
	.columns-input{width:80px}
	.item{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--theme-border);border-radius:6px;background:var(--theme-panel)}
	.icon-button{width:58px;min-width:58px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#0d192e;border:1px solid #2b4264;border-radius:5px;color:#e2e8f0;cursor:pointer}
	.icon-button span{font-size:27px;line-height:1.1}
	.icon-button small{font-size:9px;color:#94a3b8}
	.fields{flex:1;min-width:0;display:grid;gap:6px}
	.text-input{width:100%}
	.timing{display:flex;align-items:center;gap:8px}
	.timing label{font-size:11px;color:var(--theme-text)}
	.timing input{width:90px;padding:4px 6px}
	button{cursor:pointer}
	.delete{margin-left:auto;padding:4px 9px}
	.delete:disabled{opacity:.3;cursor:not-allowed}
	.picker{padding:12px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:7px;display:grid;gap:10px}
	.picker-header{display:flex;justify-content:space-between;align-items:center;color:var(--theme-text)}
	.search{width:100%}
	.icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:5px;max-height:300px;overflow-y:auto;padding:3px}
	.icon-option{min-width:0;min-height:65px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:#0d192e;border:1px solid #2b4264;border-radius:5px;color:#e2e8f0;padding:5px}
	.icon-option:hover{background:#1d3451;border-color:#6094d0}
	.icon-option span{font-size:27px;line-height:1.2}
	.icon-option small{font-size:9px;color:#aebed1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
	.empty{color:var(--theme-text);font-size:13px}
	.custom{display:grid;gap:7px;padding-top:10px;border-top:1px solid var(--theme-border);color:var(--theme-text);font-size:12px}
	.custom-row{display:flex;align-items:center;gap:10px}
	.custom-row input{flex:1;min-width:0}
	.custom-preview{font-size:30px;min-width:40px;text-align:center}
	.custom small{color:#94a3b8}
	.custom button{justify-self:end;padding:5px 14px}
	.add-button{justify-self:start;padding:6px 12px}
	@media(max-width:500px){.icon-grid{grid-template-columns:repeat(5,minmax(0,1fr))}.item{gap:6px}.icon-button{width:48px;min-width:48px}}
</style>
