<script>
	import { onMount } from "svelte";
	import { send } from "$lib/send";

	let form = { slug: "", title: "", body: "", tags: "[]" };
	let message = "";
	let slug = "";

	onMount(async () => {
		slug = new URLSearchParams(location.search).get("slug");
		if (!slug) {
			message = "Missing SVG slug";
			return;
		}
		try {
			const data = await send("svg", "get", { slug });
			form = { ...data, tags: JSON.stringify(data.tags ?? []) };
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		}
	});

	async function submit() {
		message = "Saving...";
		try {
			const changes = {
				title: form.title,
				body: form.body,
				tags: JSON.parse(form.tags)
			};
			const data = await send("svg", "update", { slug, changes });
			form = { ...data, tags: JSON.stringify(data.tags ?? []) };
			message = `Updated: ${data.slug}`;
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		}
	}
</script>

<div class="page">
	<h1>Edit SVG</h1>

	<label>
		Title
		<input bind:value={form.title} required>
	</label>

	<label>
		Tags
		<input bind:value={form.tags} placeholder='["number-line","math"]'>
	</label>

	{#if form.body}
		<div class="preview-section">
			<strong>Live Preview</strong>
			<div class="svg-preview">
				{@html form.body}
			</div>
		</div>
	{/if}

	<form on:submit|preventDefault={submit}>
		<label>
			SVG
			<textarea class="body" bind:value={form.body} required></textarea>
		</label>
		<button type="submit">Update SVG</button>
	</form>

	{#if message}
		<p class="message">{message}</p>
	{/if}
</div>

<style>
	.page {
		max-width: 800px;
		color: aliceblue;
		margin: 30px auto;
		padding: 0 24px;
		font-family: system-ui, sans-serif;
	}

	h1 { margin-bottom: 24px; }

	label {
		display: grid;
		gap: 6px;
		font-weight: 600;
		margin-bottom: 18px;
	}

	input, textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid #bbb;
		border-radius: 5px;
		font: inherit;
		font-weight: 400;
		background: white;
		color: #222;
	}

	.preview-section {
		margin: 20px 0;
	}

	.preview-section strong {
		display: block;
		margin-bottom: 8px;
	}

	.svg-preview {
		width: 100%;
		max-width: 520px;
		height: 300px;
		background: #18243a;
		border: 1px solid #53627a;
		border-radius: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		padding: 10px;
		box-sizing: border-box;
	}

	.svg-preview :global(svg) {
		width: 100%;
		height: 100%;
		max-width: 100%;
		max-height: 100%;
	}

	textarea.body {
		min-height: 400px;
		font-family: monospace;
		font-size: 13px;
	}

	button {
		padding: 10px 20px;
		border: 0;
		border-radius: 5px;
		background: #222;
		color: white;
		font: inherit;
		cursor: pointer;
	}

	button:hover { background: #444; }

	.message {
		margin-top: 20px;
		padding: 12px;
		background: #eee;
		color: #222;
		border-radius: 5px;
	}
</style>