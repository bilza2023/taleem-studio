
<script>
	import EditableField from "../components/EditableField.svelte";
	import ImagePicker from "../components/ImagePicker.svelte";
	import { ContentType } from "$lib/taleem-player/enums";
	import Icons from "$lib/Editor/assets/Icons.js";

	export let slide;
	export let runningTime;

	const iconEntries = Object.entries(Icons)
		.map(([name, value]) => ({ name, value: String(value).trim() }))
		.filter(icon => icon.value);

	const itemTypes = [
		{ value: ContentType.TITLE, label: "Title" },
		{ value: ContentType.HEADING, label: "Heading" },
		{ value: ContentType.PARA, label: "Paragraph" },
		{ value: ContentType.IMAGE, label: "Image" },
		{ value: ContentType.ICON, label: "Icon + Caption" }
	];

	let activePicker = -1;
	let search = "";
	let customIcon = "";

	$: filteredIcons = iconEntries.filter(icon =>
		icon.name.toLowerCase().includes(search.toLowerCase()) ||
		icon.value.includes(search)
	);

	function addItem(type) {
		slide.data = [...slide.data, {
			name: type,
			content: type === ContentType.ICON
				? { icon: "💡", caption: "" }
				: "",
			showAt: runningTime ?? 0
		}];
	}

	function deleteItem(item) {
		slide.data = slide.data.filter(x => x !== item);
		if (activePicker >= slide.data.length) activePicker = -1;
	}

	function updateShowAt(item, event) {
		item.showAt = Number(event.currentTarget.value);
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

	function updateIconContent(item, patch) {
		item.content = { ...item.content, ...patch };
		slide.data = [...slide.data];
	}

	function openPicker(index, item) {
		activePicker = activePicker === index ? -1 : index;
		search = "";
		customIcon = item.content.icon ?? "";
	}

	function selectIcon(item, value) {
		updateIconContent(item, { icon: value });
		activePicker = -1;
	}

	function setCustomIcon(item, value) {
		customIcon = value;
		updateIconContent(item, { icon: value });
	}
</script>

<div class="narration-editor">
	<div class="toolbar">
		<strong>Narration Sequence</strong>
		<span>{slide.data.length} items</span>
	</div>

	{#each slide.data as item, i}
		<section class="item">
			<header class="item-header">
				<strong>{item.name} {i + 1}</strong>
				<div class="timing">
					<span>Show</span>
					<input type="number" min="0" step="0.1"
						value={item.showAt ?? 0}
						on:input={e => updateShowAt(item, e)}/>
					<button type="button" title="Use Current Time"
						on:click={() => setShowAt(item)}>⏱</button>
					<button type="button" title="Delete item"
						on:click={() => deleteItem(item)}>✖</button>
				</div>
			</header>

			{#if item.name === ContentType.IMAGE}
				<ImagePicker value={item.content} onUse={slug => useImage(item, slug)}/>

			{:else if item.name === ContentType.ICON}
				<div class="icon-editor">
					<button type="button" class="icon-preview"
						title="Choose icon"
						on:click={() => openPicker(i, item)}>
						<span>{item.content?.icon || "＋"}</span>
						<small>Change</small>
					</button>
					<div class="caption-field">
						<label>Caption</label>
						<textarea rows="2"
							value={item.content?.caption ?? ""}
							placeholder="Describe this visual concept..."
							on:input={e => updateIconContent(item, { caption: e.currentTarget.value })}></textarea>
					</div>
				</div>

				{#if activePicker === i}
					<div class="picker">
						<div class="picker-header">
							<strong>Visual Vocabulary</strong>
							<button type="button" on:click={() => activePicker = -1}>✖</button>
						</div>

						<input class="search" type="search"
							bind:value={search}
							placeholder="Search icons by name or character..."/>

						<div class="icon-grid">
							{#each filteredIcons as icon}
								<button type="button" class="icon-option"
									title={icon.name}
									on:click={() => selectIcon(item, icon.value)}>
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
									on:input={e => setCustomIcon(item, e.currentTarget.value)}/>
								<span>{customIcon}</span>
							</div>
							<small>Any emoji, symbol or Unicode character.</small>
							<button type="button" on:click={() => activePicker = -1}>Done</button>
						</div>
					</div>
				{/if}

			{:else}
				<EditableField label={item.name} object={item}
					property="content" multiline={true} {runningTime}/>
			{/if}
		</section>
	{/each}

	<div class="add-item">
		{#each itemTypes as type}
			<button type="button" on:click={() => addItem(type.value)}>+ {type.label}</button>
		{/each}
	</div>
</div>

<style>
	.narration-editor{display:flex;flex-direction:column;gap:9px}
	.toolbar,.item-header,.picker-header{display:flex;align-items:center;justify-content:space-between;gap:8px}
	.toolbar{color:var(--theme-text)}
	.toolbar span{font-size:12px;opacity:.65}
	.item{padding:9px;border:1px solid var(--theme-border);border-radius:5px;display:grid;gap:8px}
	.item-header{color:var(--theme-text);text-transform:capitalize}
	.timing{display:flex;align-items:center;gap:5px;font-size:12px}
	.timing input{width:70px;padding:4px;background:#0d192e;border:1px solid #2b4264;border-radius:3px;color:#e2e8f0}
	button{padding:5px 8px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
	.icon-editor{display:flex;align-items:center;gap:10px}
	.icon-preview{width:58px;min-width:58px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#0d192e;border:1px solid #2b4264}
	.icon-preview span{font-size:28px}
	.icon-preview small{font-size:9px;color:#94a3b8}
	.caption-field{flex:1;min-width:0;display:grid;gap:5px}
	.caption-field label{font-size:12px;color:var(--theme-text)}
	textarea,input{box-sizing:border-box;background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:4px;padding:7px}
	textarea{width:100%;resize:vertical}
	.picker{padding:10px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:6px;display:grid;gap:9px}
	.picker-header{color:var(--theme-text)}
	.search{width:100%}
	.icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(65px,1fr));gap:5px;max-height:240px;overflow-y:auto;padding:2px}
	.icon-option{min-width:0;min-height:60px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:#0d192e;border:1px solid #2b4264}
	.icon-option:hover{background:#1d3451;border-color:#6094d0}
	.icon-option span{font-size:25px}
	.icon-option small{font-size:9px;color:#aebed1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
	.empty{font-size:12px;color:var(--theme-text)}
	.custom{display:grid;gap:6px;padding-top:9px;border-top:1px solid var(--theme-border);color:var(--theme-text);font-size:12px}
	.custom-row{display:flex;align-items:center;gap:10px}
	.custom-row input{flex:1;min-width:0}
	.custom-row span{font-size:28px;min-width:35px;text-align:center}
	.custom small{color:#94a3b8}
	.custom button{justify-self:end}
	.add-item{display:flex;flex-wrap:wrap;gap:7px}
	@media(max-width:500px){.icon-grid{grid-template-columns:repeat(5,minmax(0,1fr))}.item-header{align-items:flex-start;flex-direction:column}.icon-editor{align-items:flex-start}}
</style>
