<script>
	import { page } from "$app/state";
	import { marked } from "marked";

	const files = import.meta.glob("/src/lib/docs/**/*.md", {
		query: "?raw",
		import: "default",
		eager: true
	});

	const docs = Object.entries(files)
		.map(([path, text]) => {
			const file = path.split("/").pop().replace(/\.md$/, "");
			const slug = file.replace(/^\d+-/, "");
			const title = text.match(/^#\s+(.+)$/m)?.[1] ?? slug;
			return { file, slug, title, text };
		})
		.sort((a, b) => a.file.localeCompare(b.file));

	const slug = $derived(page.url.searchParams.get("doc") ?? docs[0]?.slug);
	const current = $derived(docs.find((d) => d.slug === slug));
	const html = $derived(current ? marked.parse(current.text) : "");
</script>

<svelte:head>
	<title>{current?.title ?? "Documentation"} | Taleem Super Admin</title>
</svelte:head>

<div class="docs">
	<aside>
		<div class="aside-title">
			<span>📚</span>
			Documentation
		</div>

		<nav>
			{#each docs as d (d.slug)}
				<a href="?doc={d.slug}" class:active={d.slug === slug}>
					{d.title}
				</a>
			{/each}
		</nav>

		{#if !docs.length}
			<p class="muted">No docs yet — add .md files to src/lib/docs/</p>
		{/if}
	</aside>

	<article class="doc">
		{#if current}
			{@html html}
		{:else if docs.length}
			<p class="muted">Doc "{slug}" not found.</p>
		{:else}
			<p class="muted">No documentation available.</p>
		{/if}
	</article>
</div>

<style>
	:global(body) {
		background: #211d1e;
		color: #e8e1df;
	}

	.docs {
		display: grid;
		grid-template-columns: 250px minmax(0, 1fr);
		gap: 1rem;
		max-width: 1900px;
		margin: 0 auto;
		padding: 1.25rem;
		box-sizing: border-box;
		color: #e8e1df;
		font-size: 1rem;
	}

	/* ───── DOCUMENT SIDEBAR ───── */
	aside {
		position: sticky;
		top: 1rem;
		align-self: start;
		max-height: calc(100vh - 2rem);
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: .25rem;
		padding: .8rem;
		background: #292324;
		border: 1px solid #49383a;
		border-radius: 9px;
	}

	.aside-title {
		display: flex;
		align-items: center;
		gap: .6rem;
		padding: .5rem .55rem .85rem;
		margin-bottom: .4rem;
		border-bottom: 1px solid #49383a;
		color: #e0b968;
		font-size: 1rem;
		font-weight: 700;
	}

	aside nav {
		display: flex;
		flex-direction: column;
		gap: .2rem;
	}

	aside a {
		display: block;
		padding: .6rem .7rem;
		border-radius: 5px;
		border-left: 3px solid transparent;
		color: #b9acad;
		text-decoration: none;
		font-size: .88rem;
		line-height: 1.4;
		transition: background .15s, color .15s;
	}

	aside a:hover {
		color: #f0d9a5;
		background: #382c2e;
	}

	aside a.active {
		color: #f0c674;
		background: #493035;
		border-left-color: #d6ad60;
		font-weight: 600;
	}

	.muted {
		color: #a18f91;
		font-size: .88rem;
	}

	/* ───── DOCUMENT READING AREA ───── */
	.doc {
		min-width: 0;
		padding: 2rem clamp(1.25rem, 3vw, 3rem);
		background: #292324;
		border: 1px solid #49383a;
		border-radius: 9px;
		color: #e3dada;
		font-size: 1rem;
		line-height: 1.8;
		overflow-wrap: anywhere;
	}

	.doc :global(h1) {
		max-width: 110ch;
		margin: 0 0 1.75rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid #594044;
		color: #f0c674;
		font-size: 1.9rem;
		line-height: 1.35;
	}

	.doc :global(h2) {
		max-width: 110ch;
		margin: 2.5rem 0 1rem;
		padding-bottom: .55rem;
		border-bottom: 1px solid #49383a;
		color: #e8c47d;
		font-size: 1.4rem;
		line-height: 1.4;
	}

	.doc :global(h3) {
		margin: 1.8rem 0 .7rem;
		color: #d6ad60;
		font-size: 1.12rem;
	}

	.doc :global(p),
	.doc :global(li) {
		max-width: 110ch;
		margin-top: .65rem;
		margin-bottom: .85rem;
		color: #d1c6c5;
		line-height: 1.9;
		unicode-bidi: plaintext;
	}

	.doc :global(ul),
	.doc :global(ol) {
		padding-inline-start: 1.7rem;
	}

	.doc :global(li) {
		padding-inline-start: .2rem;
		margin-bottom: .4rem;
	}

	.doc :global(a) {
		color: #e0b968;
		text-decoration: none;
	}

	.doc :global(a:hover) {
		color: #f5d797;
		text-decoration: underline;
	}

	.doc :global(hr) {
		border: none;
		border-top: 1px solid #49383a;
		margin: 2.25rem 0;
	}

	/* ───── INLINE CODE ───── */
	.doc :global(code) {
		font-family: ui-monospace, "SFMono-Regular", Menlo, monospace;
		font-size: .88em;
		padding: .15em .4em;
		border-radius: 4px;
		background: #191617;
		color: #e5bd70;
	}

	/* ───── CODE BLOCKS ───── */
	.doc :global(pre) {
		margin: 1.25rem 0;
		padding: 1.2rem;
		overflow-x: auto;
		border-radius: 7px;
		background: #191617;
		border: 1px solid #49383a;
		line-height: 1.6;
	}

	.doc :global(pre code) {
		padding: 0;
		background: transparent;
		color: #ded4d1;
		font-size: .85rem;
	}

	/* ───── TABLES ───── */
	.doc :global(table) {
		width: 100%;
		margin: 1.25rem 0;
		border-collapse: collapse;
		font-size: .9rem;
	}

	.doc :global(th),
	.doc :global(td) {
		padding: .7rem .85rem;
		text-align: start;
		border-bottom: 1px solid #49383a;
		color: #d1c6c5;
	}

	.doc :global(th) {
		background: #382c2e;
		color: #e0b968;
		font-weight: 600;
	}

	/* ───── BLOCKQUOTES ───── */
	.doc :global(blockquote) {
		margin: 1.25rem 0;
		padding: .8rem 1.2rem;
		border-left: 3px solid #c99e50;
		border-radius: 0 6px 6px 0;
		background: #35292b;
		color: #d8c6bd;
	}

	.doc :global(blockquote p) {
		margin: .3rem 0;
	}

	/* ───── MOBILE ───── */
	@media (max-width: 800px) {
		.docs {
			grid-template-columns: 1fr;
			padding: .75rem;
			gap: .75rem;
		}

		aside {
			position: static;
			max-height: none;
		}

		aside nav {
			flex-direction: row;
			overflow-x: auto;
			padding-bottom: .4rem;
		}

		aside a {
			white-space: nowrap;
		}

		.doc {
			padding: 1.25rem;
			font-size: .95rem;
		}

		.doc :global(h1) {
			font-size: 1.55rem;
		}

		.doc :global(h2) {
			font-size: 1.2rem;
		}
	}
</style>