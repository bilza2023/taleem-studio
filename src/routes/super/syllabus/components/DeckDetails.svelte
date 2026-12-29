<script>
	import { config } from "$lib/config.js";

	let {
		deck = null, courseTitle = "", groupTitle = "",
		previewHref = "", loading = false, error = ""
	} = $props();
</script>

{#if loading}
	<p>Loading Deck...</p>
{:else if error}
	<p class="error">{error}</p>
{:else if deck}
	<div class="details">
		{#if deck.thumbnail}
			<img src={`${config.basePath}/content/images/${encodeURIComponent(deck.thumbnail)}`}
				alt={deck.title}/>
		{/if}

		<h2>{deck.title}</h2>

		<dl>
			<dt>Slug</dt><dd><code>{deck.slug}</code></dd>
			<dt>Course</dt><dd>{courseTitle || deck.courseSlug}</dd>
			<dt>Group</dt><dd>{groupTitle || deck.groupSlug}</dd>
			<dt>Type</dt><dd>{deck.type}</dd>
			<dt>Sort order</dt><dd>{deck.sortOrder ?? 0}</dd>
		</dl>

		{#if deck.description}
			<h3>Description</h3>
			<p>{deck.description}</p>
		{/if}

		{#if deck.tags?.length}
			<h3>Tags</h3>
			<div class="tags">
				{#each deck.tags as tag}<span>{tag}</span>{/each}
			</div>
		{/if}

		{#if previewHref}
			<a class="preview" href={previewHref} target="_blank" rel="noopener noreferrer">
				▶ Preview
			</a>
		{/if}
	</div>
{:else}
	<p>No Deck selected.</p>
{/if}

<style>
	.details { display:flex; flex-direction:column; gap:15px; }
	img { width:100%; max-height:210px; object-fit:contain; border-radius:7px; }
	h2,h3 { margin:0; color:var(--text); }
	h2 { font-size:20px; }
	h3 { font-size:15px; }
	dl { display:grid; grid-template-columns:85px minmax(0,1fr); gap:12px; margin:0; }
	dt { color:var(--muted); font-size:12px; }
	dd { margin:0; font-size:13px; overflow-wrap:anywhere; }
	p { font-size:13px; color:var(--muted); }
	.tags { display:flex; gap:6px; flex-wrap:wrap; }
	.tags span { padding:4px 8px; background:var(--accent); border-radius:4px; font-size:12px; }
	.preview {
		padding:10px; background:var(--accent); text-align:center;
		color:white; border-radius:5px; text-decoration:none;
	}
	.error { color:#f2a3aa; }
</style>