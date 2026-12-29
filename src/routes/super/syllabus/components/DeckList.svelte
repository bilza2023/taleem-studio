<script>
	let {
		items = [], title = "All lessons", showGroup = false, groupNames = {},
		canCreate = true, onRefresh = () => {}, onCreate, onDetails,
		onEdit, onCopy, onMove, onArchive, onDelete
	} = $props();

	let search = $state("");
	let tag = $state("");
	let copyMessage = $state("");

	let tags = $derived([...new Set(items.flatMap(item => item.tags ?? []))].sort());
	let activeTag = $derived(tags.includes(tag) ? tag : "");
	let hasMenu = $derived(!!(onEdit || onCopy || onMove || onArchive || onDelete));
	let hasActions = $derived(!!onDetails || hasMenu);

	let visible = $derived(items.filter(item => {
		const text = `${item.title ?? ""} ${item.slug}`.toLowerCase();
		return text.includes(search.toLowerCase().trim()) &&
			(!activeTag || item.tags?.includes(activeTag));
	}));

	function action(e, item) {
		const value = e.currentTarget.value;
		e.currentTarget.value = "";
		({ edit: onEdit, copy: onCopy, move: onMove,
			archive: onArchive, delete: onDelete })[value]?.(item);
	}

	async function copySlug(slug) {
		try {
			await navigator.clipboard.writeText(slug);
			copyMessage = `Copied: ${slug}`;
		} catch {
			copyMessage = "Unable to copy slug.";
		}
	}
</script>

<div class="deck-list">
	<header>
		<div>
			<h2>{title}</h2>
			<small>{items.length} items</small>
		</div>
		{#if onCreate}
			<button class="primary" disabled={!canCreate} onclick={onCreate}>+ Add Deck</button>
		{/if}
	</header>

	<div class="filters">
		<input type="search" placeholder="Search title or slug..." bind:value={search}/>
		<select value={activeTag} onchange={e => tag = e.currentTarget.value} aria-label="Filter tags">
			<option value="">All tags</option>
			{#each tags as item}<option value={item}>{item}</option>{/each}
		</select>
		<button onclick={onRefresh}>↻ Refresh</button>
	</div>

	{#if copyMessage}<small role="status">{copyMessage}</small>{/if}

	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th>Title</th>
					<th>Slug</th>
					{#if showGroup}<th>Group</th>{/if}
					<th>Type</th>
					{#if hasActions}<th>Actions</th>{/if}
				</tr>
			</thead>

			<tbody>
				{#each visible as item (item.slug)}
					<tr>
						<td>{item.title}</td>
						<td><button class="slug" title="Copy slug" onclick={() => copySlug(item.slug)}>{item.slug}</button></td>
						{#if showGroup}<td>{groupNames[item.groupSlug] ?? item.groupSlug}</td>{/if}
						<td>{item.type}</td>

						{#if hasActions}
							<td>
								<div class="actions">
									{#if onDetails}<button onclick={() => onDetails(item)}>Details</button>{/if}
									{#if hasMenu}
										<select class="menu" value="" aria-label={`Actions for ${item.title}`}
											onchange={e => action(e, item)}>
											<option value="">⋯</option>
											{#if onEdit}<option value="edit">Edit metadata</option>{/if}
											{#if onCopy}<option value="copy">Copy Deck</option>{/if}
											{#if onMove}<option value="move">Move Deck</option>{/if}
											{#if onArchive}<option value="archive">Archive</option>{/if}
											{#if onDelete}<option value="delete">Delete</option>{/if}
										</select>
									{/if}
								</div>
							</td>
						{/if}
					</tr>
				{:else}
					<tr>
						<td colspan={3 + Number(showGroup) + Number(hasActions)} class="empty">No content found.</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.deck-list { min-width:0; }
	header { display:flex; justify-content:space-between; align-items:center; gap:12px; }
	h2 { margin:0 0 3px; font-size:22px; color:var(--text); }
	small { color:var(--muted); }
	.filters { display:flex; gap:10px; margin:18px 0; flex-wrap:wrap; }
	input,select,button {
		width:auto; margin:0; padding:9px 12px; font-size:13px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px;
	}
	input { flex:1; min-width:160px; }
	button { cursor:pointer; }
	button:hover,.primary { background:var(--accent); }
	button:disabled { opacity:.5; cursor:not-allowed; }
	.table-wrap { overflow-x:auto; border:1px solid var(--border); border-radius:8px; }
	table { width:100%; margin:0; border-collapse:collapse; }
	th,td {
		padding:12px; text-align:left; background:transparent;
		border-bottom:1px solid var(--border); color:var(--text); font-size:13px;
	}
	th { background:var(--surface); }
	tr:last-child td { border-bottom:0; }
	.slug { font-family:monospace; font-size:11px; padding:4px 7px; text-align:left; }
	.empty { padding:25px; text-align:center; color:var(--muted); }
	.actions { display:flex; gap:6px; align-items:center; }
	.menu { width:45px; }
</style>