
<script>
	// src/lib/components/ImagePicker.svelte
	import { onMount } from "svelte";
	import { send } from "$lib/send/index.js";
	import { config } from "$lib/config.js";

	export let value = "";
	export let onUse = () => {};
	export let type = "both"; // "image" | "svg" | "both"
	export let svgEditRoute = "/admin/edit/svg";
	export let imageEditRoute = "/admin/edit/image";

	let files = [];
	let selected = "";
	let sortMode = "recent";
	let loadError = "";

	onMount(load);

	// Normalize supported API response formats.
	function normalize(res) {
		if (Array.isArray(res)) return res;
		if (Array.isArray(res?.items)) return res.items;

		const out = [];
		for (const [key, list] of Object.entries(res ?? {})) {
			if (!Array.isArray(list)) continue;
			const k = key.toLowerCase();
			const assetType = k.startsWith("svg")
				? "SVG"
				: k.startsWith("image")
					? "IMAGE"
					: k.toUpperCase();

			for (const asset of list) out.push({ ...asset, type: assetType });
		}
		return out;
	}

	function isAllowed(file) {
		const mode = String(type || "both").toLowerCase();
		if (mode === "image") return file.type === "IMAGE";
		if (mode === "svg") return file.type === "SVG";
		return file.type === "IMAGE" || file.type === "SVG";
	}

	async function load() {
		try {
			const res = await send("assets", "list", {});
			files = normalize(res).map(a => ({
				...a,
				type: String(a.type ?? "").toUpperCase()
			})).filter(isAllowed);

			if (!value && files.length) selected = files[0].slug;

			if (!files.length) {
				console.warn(`ImagePicker: no ${type} assets found`, res);
			}
		} catch (err) {
			console.error("ImagePicker:", err);
			loadError = err.message || "Unable to load assets";
		}
	}

	$: if (value) selected = value;

	function sortFiles(list) {
		const sorted = [...list];
		if (sortMode === "recent") {
			sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
		} else {
			sorted.sort((a, b) => a.slug.localeCompare(b.slug));
		}
		return sorted;
	}

	function toggleSort() {
		sortMode = sortMode === "recent" ? "alphabetical" : "recent";
	}

	function handleChange() {
		onUse(selected);
	}

	$: svgFiles = sortFiles(files.filter(f => f.type === "SVG"));
	$: imageFiles = sortFiles(files.filter(f => f.type === "IMAGE"));
	$: selectedFile = files.find(f => f.slug === selected);

	$: previewSrc = selectedFile
		? `${config.basePath}/content/images/${selectedFile.slug}`
		: "";

	$: editHref = selectedFile
		? selectedFile.type === "SVG"
			? `${svgEditRoute}?slug=${encodeURIComponent(selectedFile.slug)}`
			: `${imageEditRoute}?slug=${encodeURIComponent(selectedFile.slug)}`
		: "";
</script>

<div class="image-picker">
	{#if previewSrc}
		<img class="preview" src={previewSrc} alt={selected} />
	{/if}

	<label>
		<span>Library</span>
		<select bind:value={selected} on:change={handleChange}>
			{#if type === "both"}
				<optgroup label="SVG">
					{#each svgFiles as file}
						<option value={file.slug}>{file.slug}</option>
					{/each}
				</optgroup>
				<optgroup label="Image">
					{#each imageFiles as file}
						<option value={file.slug}>{file.slug}</option>
					{/each}
				</optgroup>
			{:else}
				{#each files as file}
					<option value={file.slug}>{file.slug}</option>
				{/each}
			{/if}
		</select>
	</label>

	<button
		type="button"
		class="sort-toggle"
		on:click={toggleSort}
		title={sortMode === "recent" ? "Sorted by recent — click for A–Z" : "Sorted A–Z — click for recent"}
	>
		{sortMode === "recent" ? "🕓" : "🔤"}
	</button>

	{#if editHref}
		<a class="edit-link" href={editHref} target="_blank" rel="noopener" title="Edit this asset">
			✎
		</a>
	{/if}

	{#if loadError}
		<span class="error">{loadError}</span>
	{/if}
</div>

<style>
	.image-picker {
		display:flex;
		align-items:center;
		gap:7px;
		flex-wrap:wrap;
	}

	.preview {
		width:72px;
		height:72px;
		object-fit:cover;
		border:1px solid var(--theme-border);
		border-radius:5px;
		background:color-mix(in srgb,var(--theme-panel) 90%,black);
	}

	label {
		display:flex;
		align-items:center;
		gap:7px;
		white-space:nowrap;
	}

	label > span {
		color:var(--theme-text);
		opacity:.7;
		font-size:12px;
	}

	select {
		height:30px;
		padding:4px 8px;
		box-sizing:border-box;
		border:1px solid var(--theme-border);
		border-radius:5px;
		background:color-mix(in srgb,var(--theme-panel) 90%,black);
		color:var(--theme-text);
		font-size:12px;
		width:190px;
	}

	optgroup {
		color:var(--theme-accent);
		font-weight:700;
		font-style:normal;
	}

	.sort-toggle,
	.edit-link {
		height:30px;
		width:34px;
		display:flex;
		align-items:center;
		justify-content:center;
		padding:0;
		border:1px solid var(--theme-border);
		border-radius:5px;
		background:color-mix(in srgb,var(--theme-panel) 90%,black);
		font-size:16px;
		cursor:pointer;
	}

	.sort-toggle { color:var(--theme-text); }
	.edit-link { color:var(--theme-accent); text-decoration:none; }

	.sort-toggle:hover,
	.edit-link:hover {
		background:color-mix(in srgb,var(--theme-panel) 80%,black);
	}

	.error {
		color:#ef7777;
		font-size:12px;
	}
</style>
