
<script>
	import { bundleDeck, downloadJSON } from "./js/bundleDeck.js";
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";
	import { config } from "$lib/config.js";
	import { onMount } from "svelte";
	import Tags from "$lib/components/Tags.svelte";
	import ImagePicker from "$lib/components/ImagePicker.svelte";
	import tagsList from "$lib/utils/tags-list.json";

	let toast = $state("");
	let toastTimer;
	let deleting = $state(false);
	let archiving = $state(false);
	let bundling = $state(false);

	let form = $state({
		slug: "", title: "", description: "", thumbnail: "", body: "",
		narration: "", courseSlug: "", groupSlug: "", type: "ARTICLE",
		status: "DRAFT", sortOrder: 0, allowCommunication: true,
		meta: "", tags: []
	});

	let message = $state("Loading...");
	let loading = $state(true);
	let saving = $state(false);

	const enc = encodeURIComponent;
	const base = config.basePath;

	const coursePageUrl = () =>
		`${base}/super/course?course=${enc(form.courseSlug)}&group=${enc(form.groupSlug)}`;

	function showToast(text) {
		toast = text;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => toast = "", 2500);
	}

	function useThumbnail(slug) {
		form.thumbnail = slug;
	}

	function parseTags(raw) {
		if (Array.isArray(raw)) return raw;
		try {
			const value = JSON.parse(raw ?? "[]");
			return Array.isArray(value) ? value : [];
		} catch {
			return [];
		}
	}

	async function load() {
		try {
			const course = page.url.searchParams.get("course");
			const group = page.url.searchParams.get("group");
			const slug = page.url.searchParams.get("slug");

			if (!slug) throw new Error("slug is required");

			const data = await send("library", "get", { slug });
			if (!data) throw new Error(`"${slug}" not found`);

			form = {
				slug: data.slug,
				title: data.title ?? "",
				description: data.description ?? "",
				thumbnail: data.thumbnail ?? "",
				body: data.body ?? "",
				narration: data.narration ?? "",
				courseSlug: data.courseSlug ?? course ?? "",
				groupSlug: data.groupSlug ?? group ?? "",
				type: data.type ?? "ARTICLE",
				status: data.status ?? "DRAFT",
				sortOrder: data.sortOrder ?? 0,
				allowCommunication: data.allowCommunication ?? true,
				meta: data.meta ?? "",
				tags: parseTags(data.tags)
			};

			message = "";
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		} finally {
			loading = false;
		}
	}

	async function submit() {
		if (saving) return;

		message = "Saving...";
		saving = true;

		try {
			const data = await send("library", "update", {
				slug: form.slug,
				changes: {
					title: form.title,
					description: form.description,
					thumbnail: form.thumbnail,
					body: form.body,
					narration: form.narration,
					type: form.type,
					status: form.status,
					sortOrder: Number(form.sortOrder) || 0,
					allowCommunication: form.allowCommunication,
					meta: form.meta,
					tags: form.tags
				}
			});

			if (data?.status) form.status = data.status;
			message = `Saved: ${data?.slug ?? form.slug}`;
			showToast("✓ Content saved successfully");
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
			showToast("✕ Save failed");
		} finally {
			saving = false;
		}
	}

	async function archiveContent() {
		if (!confirm(`Archive "${form.slug}"? Students will no longer see it.`)) return;

		archiving = true;
		message = "Archiving...";

		try {
			const data = await send("library", "archive", { slug: form.slug });
			form.status = data?.status ?? "ARCHIVED";
			message = "Archived.";
			showToast("Content archived");
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		} finally {
			archiving = false;
		}
	}

	async function deleteContent() {
		if (!confirm(`Delete "${form.slug}" permanently?\nThis cannot be undone.`)) return;

		deleting = true;
		message = "Deleting...";

		try {
			await send("library", "delete", { slug: form.slug });
			goto(coursePageUrl());
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
			deleting = false;
		}
	}

	async function downloadBundle() {
		let deck;

		try {
			deck = JSON.parse(form.body);
		} catch {
			alert("Deck JSON is invalid — fix it before bundling.");
			return;
		}

		bundling = true;

		try {
			const bundle = await bundleDeck(deck);
			if (bundle.missing.length) {
				alert(`Missing SVGs:\n${bundle.missing.join("\n")}`);
			}
			downloadJSON(bundle, `${form.slug}.bundle.json`);
		} catch (error) {
			console.error(error);
			alert(`Bundle failed: ${error.message}`);
		} finally {
			bundling = false;
		}
	}

	onMount(() => {
		function handleKeydown(e) {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
				e.preventDefault();
				if (!loading && !saving) submit();
			}
		}

		window.addEventListener("keydown", handleKeydown);

		return () => {
			window.removeEventListener("keydown", handleKeydown);
			clearTimeout(toastTimer);
		};
	});

	$effect(() => {
		load();
	});
</script>

<div class="page">
	{#if loading}
		<p>{message}</p>
	{:else}
		<div class="eyebrow">TALEEM / PLATFORM CONTROL</div>
		<h1>Edit {form.type === "PLAYER" ? "Player" : form.type === "MCQ" ? "MCQ" : "Article"}</h1>

		<!-- Compact identity strip -->
		<div class="identity">
			<div><span>SLUG</span><strong>{form.slug}</strong></div>
			<div><span>COURSE</span><strong>{form.courseSlug}</strong></div>
			<div><span>GROUP</span><strong>{form.groupSlug}</strong></div>
			<div><span>STATUS</span><strong class:published={form.status === "PUBLISHED"}>{form.status}</strong></div>
		</div>

		<!-- Toolbar -->
		<div class="toolbar">
			<a class="editor-link" href={coursePageUrl()}>← Back to chapter</a>

			{#if form.type === "PLAYER"}
				<a class="editor-link" href={`${base}/super/edit/editor?course=${enc(form.courseSlug)}&group=${enc(form.groupSlug)}&slug=${enc(form.slug)}&role=PLAYER`}>Slide Editor 🚧</a>
				<a class="editor-link" href={`${base}/super/timings?slug=${enc(form.slug)}`}>Timings 🚦</a>
				<a class="editor-link" href={`${base}/player?lesson=${enc(form.slug)}`} target="_blank">Play ▶</a>
				<button type="button" class="editor-link" onclick={downloadBundle} disabled={bundling}>
					{bundling ? "Bundling…" : "Bundle 🎒"}
				</button>
			{:else if form.type === "ARTICLE"}
				<a class="editor-link" href={`${base}/articles?article=${enc(form.slug)}`} target="_blank">View ▶</a>
			{/if}

			<a class="editor-link" href={`${base}/super/edit/move?course=${enc(form.courseSlug)}&group=${enc(form.groupSlug)}&slug=${enc(form.slug)}`}>Move 🚜</a>
			<a class="editor-link" href={`${base}/super/edit/copy?course=${enc(form.courseSlug)}&group=${enc(form.groupSlug)}&slug=${enc(form.slug)}`}>Copy 🏗️</a>
			<a class="editor-link" href={`${base}/super/narration?course=${enc(form.courseSlug)}&group=${enc(form.groupSlug)}&slug=${enc(form.slug)}`}>Narration 📢</a>
		</div>

		<!-- Tags -->
		<div class="tags-section">
			<Tags
				available={tagsList}
				tags={form.tags}
				onChange={(next) => (form.tags = next)}
			/>
		</div>

		<form onsubmit={(e) => { e.preventDefault(); submit(); }}>

			<!-- Compact first row -->
			<div class="top-fields">
				<label>
					Type
					<select bind:value={form.type}>
						<option value="ARTICLE">Article</option>
						<option value="PLAYER">Player</option>
						<option value="MCQ">MCQ</option>
					</select>
				</label>

				<label>
					Status
					<select bind:value={form.status}>
						<option value="DRAFT">Draft</option>
						<option value="PUBLISHED">Published</option>
						<option value="ARCHIVED">Archived</option>
					</select>
				</label>

				<label class="title-field">
					Title
					<input bind:value={form.title} required />
				</label>
			</div>

			<label>
				Thumbnail
				<ImagePicker value={form.thumbnail} onUse={useThumbnail} />
			</label>

			<label>
				{form.type === "PLAYER" ? "Deck JSON" : "Body"}
				<textarea class="body" bind:value={form.body}></textarea>
			</label>

			<label>
				Description
				<textarea bind:value={form.description}></textarea>
			</label>

			{#if form.type === "PLAYER"}
				<label>
					Narration
					<textarea
						class="narration"
						bind:value={form.narration}
						placeholder="What to say — the final script to be recorded as audio"
					></textarea>
				</label>
			{/if}

			<div class="secondary-fields">
				<label>
					Sort Order
					<input type="number" bind:value={form.sortOrder} />
				</label>

				<label class="check">
					<input type="checkbox" bind:checked={form.allowCommunication} />
					Allow rating
				</label>
			</div>

			<label>
				Meta
				<textarea bind:value={form.meta}></textarea>
			</label>

			<div class="form-actions">
				<span class="shortcut-hint">Ctrl + S to save</span>
				<button type="submit" disabled={saving}>
					{saving ? "Saving..." : "Save Content"}
				</button>
			</div>
		</form>

		{#if message}
			<p class="message">{message}</p>
		{/if}

		<!-- Danger zone -->
		<div class="danger-zone">
			<div>
				<h3>Danger zone</h3>
				<p>Archive or permanently delete this library item.</p>
			</div>

			<div class="danger-actions">
				<button
					class="archive"
					type="button"
					onclick={archiveContent}
					disabled={saving || archiving || deleting || form.status === "ARCHIVED"}
				>
					{archiving ? "Archiving..." : form.status === "ARCHIVED" ? "Archived" : "Archive"}
				</button>

				<button
					class="delete"
					type="button"
					onclick={deleteContent}
					disabled={saving || archiving || deleting}
				>
					{deleting ? "Deleting..." : "Delete permanently"}
				</button>
			</div>
		</div>
	{/if}

	{#if toast}
		<div class="save-toast">{toast}</div>
	{/if}
</div>

<style>
	.page {
		max-width:1100px;
		margin:22px auto 50px;
		padding:0 24px;
		box-sizing:border-box;
		color:#e8e1e2;
		font-family:inherit;
	}

	.eyebrow {
		color:#d17b84;
		font-size:10px;
		font-weight:800;
		letter-spacing:1.7px;
		margin-bottom:5px;
	}

	h1 {
		margin:0 0 14px;
		color:#f2dfe2;
		font-size:25px;
	}

	h3 {
		margin:0 0 5px;
		color:#e8c6cb;
		font-size:15px;
	}

	/* Identity strip */
	.identity {
		display:flex;
		align-items:center;
		flex-wrap:wrap;
		gap:10px 26px;
		margin-bottom:14px;
		padding:10px 15px;
		background:#292426;
		border:1px solid #49383c;
		border-left:3px solid #a95c68;
		border-radius:7px;
		color:#d5c5c8;
		font-size:12px;
	}

	.identity div {
		display:flex;
		align-items:center;
		gap:6px;
		min-width:0;
	}

	.identity div span {
		color:#a87980;
		font-size:9px;
		font-weight:800;
		letter-spacing:1px;
	}

	.identity strong {
		color:#e9dadd;
		font-weight:600;
		overflow-wrap:anywhere;
	}

	.identity .published {
		color:#9dd7b0;
	}

	/* Toolbar */
	.toolbar {
		display:flex;
		flex-wrap:wrap;
		align-items:center;
		gap:6px;
		margin-bottom:12px;
	}

	.editor-link {
		display:inline-flex;
		align-items:center;
		justify-content:center;
		gap:6px;
		margin:0;
		padding:7px 11px;
		width:fit-content;
		border:1px solid #594044;
		border-radius:6px;
		background:#302629;
		color:#e5c4c8;
		font-size:11px;
		font-weight:600;
		text-decoration:none;
		cursor:pointer;
		transition:background .15s,border-color .15s;
	}

	.editor-link:hover {
		background:#493036;
		border-color:#a45c67;
	}

	button.editor-link {
		font-family:inherit;
	}

	/* Tags */
	.tags-section {
		margin:12px 0 14px;
		padding:10px 13px;
		background:#292426;
		border:1px solid #49383c;
		border-radius:7px;
	}

	/* Main form */
	form {
		display:grid;
		gap:13px;
		padding:17px;
		background:#292426;
		border:1px solid #49383c;
		border-radius:9px;
		box-shadow:0 5px 20px #0002;
	}

	label {
		display:grid;
		gap:5px;
		color:#e7dadd;
		font-size:12px;
		font-weight:600;
	}

	/* Type + Status + Title */
	.top-fields {
		display:grid;
		grid-template-columns:150px 160px minmax(200px,1fr);
		gap:12px;
		align-items:end;
		padding:12px;
		background:#211d1f;
		border:1px solid #463438;
		border-radius:7px;
	}

	.title-field {
		min-width:0;
	}

	input,textarea,select {
		box-sizing:border-box;
		width:100%;
		min-width:0;
		margin:0;
		padding:8px 10px;
		border:1px solid #514044;
		border-radius:6px;
		font:inherit;
		font-size:12px;
		font-weight:400;
		background:#211d1e;
		color:#eee5e6;
		outline:none;
	}

	input:focus,textarea:focus,select:focus {
		border-color:#b76570;
		box-shadow:0 0 0 2px #b7657025;
	}

	input::placeholder,textarea::placeholder {
		color:#887b7e;
	}

	select option {
		background:#292426;
		color:#eee5e6;
	}

	textarea {
		min-height:85px;
		resize:vertical;
	}

	textarea.body {
		min-height:380px;
		font-family:monospace;
		line-height:1.55;
	}

	textarea.narration {
		min-height:180px;
		line-height:1.6;
	}

	.secondary-fields {
		display:flex;
		align-items:center;
		gap:22px;
		flex-wrap:wrap;
	}

	.secondary-fields label:not(.check) {
		width:130px;
	}

	.check {
		display:flex;
		align-items:center;
		gap:9px;
		font-weight:400;
	}

	.check input {
		width:auto;
		accent-color:#b76570;
	}

	/* Buttons */
	button {
		width:fit-content;
		margin:0;
		padding:9px 17px;
		border:1px solid #75434a;
		border-radius:6px;
		background:#512f35;
		color:#f3dadd;
		font:inherit;
		font-size:12px;
		font-weight:600;
		cursor:pointer;
		transition:background .15s,border-color .15s;
	}

	button:hover:not(:disabled) {
		background:#693840;
		border-color:#a45c67;
	}

	button:disabled {
		opacity:.5;
		cursor:default;
	}

	.form-actions {
		display:flex;
		align-items:center;
		justify-content:space-between;
		padding-top:5px;
		border-top:1px solid #453539;
	}

	.shortcut-hint {
		color:#a58e93;
		font-size:11px;
	}

	.message {
		margin-top:12px;
		padding:10px 13px;
		background:#302629;
		color:#e8c6cb;
		border:1px solid #594044;
		border-radius:6px;
		font-size:12px;
	}

	/* Danger zone */
	.danger-zone {
		display:flex;
		align-items:center;
		justify-content:space-between;
		gap:15px;
		flex-wrap:wrap;
		margin-top:25px;
		padding:15px;
		border:1px solid #674047;
		border-radius:8px;
		background:#292426;
	}

	.danger-zone p {
		margin:0;
		color:#a7979a;
		font-size:11px;
	}

	.danger-actions {
		display:flex;
		flex-wrap:wrap;
		gap:8px;
	}

	.archive {
		background:#39301f;
		border-color:#665333;
		color:#e4c477;
	}

	.archive:hover:not(:disabled) {
		background:#514126;
		border-color:#94733d;
	}

	.delete {
		background:#382427;
		border-color:#75434a;
		color:#e5a0a5;
	}

	.delete:hover:not(:disabled) {
		background:#512b30;
		border-color:#a65b66;
	}

	/* Save notification */
	.save-toast {
		position:fixed;
		right:25px;
		bottom:25px;
		z-index:9999;
		padding:12px 20px;
		background:#245b43;
		border:1px solid #438c68;
		border-radius:7px;
		color:#d1fae5;
		font-size:13px;
		font-weight:600;
		box-shadow:0 4px 15px #0006;
	}

	@media(max-width:750px) {
		.page {
			padding:0 15px 35px;
			margin:18px auto;
		}

		.top-fields {
			grid-template-columns:1fr 1fr;
		}

		.title-field {
			grid-column:1 / -1;
		}
	}

	@media(max-width:480px) {
		form {
			padding:12px;
		}

		.top-fields {
			grid-template-columns:1fr;
		}

		.title-field {
			grid-column:auto;
		}

		.identity {
			gap:9px 15px;
		}

		.form-actions {
			gap:10px;
		}
	}
</style>
