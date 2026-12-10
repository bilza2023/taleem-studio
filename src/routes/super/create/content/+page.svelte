
<script>
	// Create ONE library item (as DRAFT). Everything else is edited afterwards.
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";

	const courseSlug = page.url.searchParams.get("course");

	const TYPES = [
		{ key: "PLAYER", label: "Deck (player)" },
		{ key: "ARTICLE", label: "Article" },
		{ key: "MCQ", label: "MCQ (beta)" }
	];

	let groups = $state([]);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state(courseSlug ? "" : "No course selected.");

	let title = $state("");
	let slug = $state("");
	let slugTouched = $state(false);
	let type = $state("PLAYER");
	let groupSlug = $state(page.url.searchParams.get("group") ?? "");

	const slugify = (s) =>
		s.toLowerCase().trim()
			.replace(/[^a-z0-9.\s-]/g, "")
			.replace(/[\s_]+/g, "-")
			.replace(/-+/g, "-")
			.replace(/^-|-$/g, "");

	function onTitle() {
		if (!slugTouched) slug = slugify(title);
	}

	async function loadGroups() {
		try {
			groups = await send("group", "list", { courseSlug });
			if (!groups.some(g => g.slug === groupSlug)) {
				groupSlug = groups[0]?.slug ?? "";
			}
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (courseSlug) loadGroups();
		else loading = false;
	});

	async function create(e) {
		e.preventDefault();
		error = "";

		const s = slugify(slug);
		if (!title.trim() || !s || !groupSlug) {
			error = "Title, slug and chapter are required.";
			return;
		}

		saving = true;
		try {
			await send("library", "create", {
				slug: s,
				courseSlug,
				groupSlug,
				type,
				title: title.trim(),
				status: "DRAFT"
			});

			goto(`/super/course?course=${encodeURIComponent(courseSlug)}&group=${encodeURIComponent(groupSlug)}`);
		} catch (err) {
			error = err.message;
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>New Lesson | Super Admin</title>
</svelte:head>

<main class="page">
	<header class="page-header">
		<div class="eyebrow">CONTENT MANAGEMENT</div>
		<h1>＋ New Lesson</h1>
		{#if courseSlug}
			<p class="subtitle">
				Course: <strong>{courseSlug}</strong>
				<span>·</span> Created as Draft
			</p>
		{/if}
	</header>

	{#if loading}
		<p class="state">Loading chapters...</p>
	{:else if !courseSlug}
		<p class="error">{error}</p>
	{:else}
		<form class="card" onsubmit={create}>
			<label>
				Title
				<input bind:value={title} oninput={onTitle}
					placeholder="Exercise 4.6 — Question 1" required />
			</label>

			<label>
				Slug
				<input bind:value={slug}
					oninput={() => slugTouched = true}
					placeholder="fbise9math-ex4.6-q01"
					class="mono" required />
				<small>Permanent ID used in links. Lowercase, numbers, dots and dashes.</small>
			</label>

			<fieldset>
				<legend>Content Type</legend>
				<div class="seg">
					{#each TYPES as t (t.key)}
						<button type="button"
							class="seg-btn"
							class:on={type === t.key}
							aria-pressed={type === t.key}
							onclick={() => type = t.key}>
							{t.label}
						</button>
					{/each}
				</div>
			</fieldset>

			<label>
				Chapter
				<select bind:value={groupSlug} required>
					{#each groups as g (g.slug)}
						<option value={g.slug}>{g.title ?? g.slug}</option>
					{/each}
				</select>
			</label>

			{#if error}
				<p class="error">{error}</p>
			{/if}

			<div class="actions">
				<button type="submit" disabled={saving || !groups.length}>
					{saving ? "Creating..." : "Create Draft"}
				</button>
			</div>
		</form>
	{/if}
</main>

<style>
	.page {
		width: min(95%, 720px);
		margin: 0 auto;
		padding: 30px 20px;
		box-sizing: border-box;
		color: #eee5e6;
	}

	.page-header { margin-bottom: 24px; }
	.eyebrow { color: #d17b84; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; }
	h1 { margin: 7px 0; font-size: 25px; color: #f1dadd; }
	.subtitle { margin: 5px 0; color: #a7979a; font-size: 13px; }
	.subtitle strong { color: #e5c9cd; }
	.subtitle span { padding: 0 5px; }

	.card {
		padding: 24px;
		border: 1px solid #403638;
		border-radius: 11px;
		background: #292426;
	}

	label, fieldset {
		display: grid;
		gap: 8px;
		margin: 0 0 22px;
		font-size: 13px;
		font-weight: 600;
		color: #e5d6d8;
	}

	fieldset { border: 0; padding: 0; }
	legend { margin-bottom: 10px; }

	input, select {
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		padding: 11px 13px;
		border: 1px solid #493b3e;
		border-radius: 7px;
		background: #211d1e;
		color: #eee5e6;
		font: inherit;
		font-weight: 400;
		outline: none;
	}

	input:focus, select:focus { border-color: #b76570; }
	input::placeholder { color: #887b7e; }
	.mono { font-family: monospace; }
	small { font-size: 11px; font-weight: 400; color: #a7979a; }

	.seg { display: flex; gap: 8px; flex-wrap: wrap; }

	.seg-btn {
		width: auto;
		margin: 0;
		padding: 9px 15px;
		border: 1px solid #493b3e;
		border-radius: 7px;
		background: #211d1e;
		color: #c9babc;
		font-size: 12px;
		cursor: pointer;
	}

	.seg-btn:hover { border-color: #75434a; }
	.seg-btn.on {
		background: #512f35;
		border-color: #a45c67;
		color: #f3dadd;
	}

	.actions { display: flex; justify-content: flex-end; }

	button[type="submit"] {
		width: auto;
		margin: 0;
		padding: 11px 22px;
		border: 1px solid #75434a;
		border-radius: 7px;
		background: #512f35;
		color: #f4dfe1;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
	}

	button[type="submit"]:hover:not(:disabled) { background: #693840; }
	button:disabled { opacity: .5; cursor: default; }

	.error { color: #e5a0a5; font-size: 13px; }
	.state { padding: 30px; text-align: center; color: #a7979a; }

	@media(max-width: 600px) {
		.page { padding: 20px 14px; }
		.card { padding: 17px; }
		.seg-btn { flex: 1; }
	}
</style>
