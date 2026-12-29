<script>
	let {
		groups = [], selected = "", counts = {}, total = 0,
		onSelect = () => {}, onCreate, onReorder, onEdit, onDelete
	} = $props();

	function action(e, group) {
		const value = e.currentTarget.value;
		e.currentTarget.value = "";
		if (value === "edit") onEdit?.(group);
		if (value === "delete") onDelete?.(group);
	}
</script>

<div class="groups">
	<h3>Groups</h3>

	{#if onCreate || onReorder}
		<div class="toolbar">
			{#if onCreate}<button class="control" onclick={onCreate}>+ Add</button>{/if}
			{#if onReorder}
				<button class="control" onclick={onReorder} disabled={groups.length < 2}>↕ Reorder</button>
			{/if}
		</div>
	{/if}

	<button class="group" class:active={selected === ""} onclick={() => onSelect("")}>
		<span>▤ All lessons</span><small>{total}</small>
	</button>

	{#each groups as group (group.slug)}
		<div class="group-row" class:active={selected === group.slug}>
			<button class="group" onclick={() => onSelect(group.slug)}>
				<span>▱ {group.title}</span><small>{counts[group.slug] ?? 0}</small>
			</button>

			{#if onEdit || onDelete}
				<select class="menu" value="" aria-label={`Actions for ${group.title}`}
					onchange={e => action(e, group)}>
					<option value="">⋯</option>
					{#if onEdit}<option value="edit">Edit</option>{/if}
					{#if onDelete}<option value="delete">Delete</option>{/if}
				</select>
			{/if}
		</div>
	{/each}
</div>

<style>
	.groups { padding:15px; border:1px solid var(--border); background:var(--surface); border-radius:8px; }
	h3 { margin:0 0 15px; color:var(--text); font-size:18px; }
	.toolbar { display:flex; gap:7px; margin-bottom:15px; }
	.control,.menu {
		width:auto; margin:0; padding:7px;
		border:1px solid var(--border); background:var(--background);
		color:var(--text); border-radius:5px; font-size:12px;
	}
	.control { cursor:pointer; }
	.control:disabled { opacity:.5; }
	.group-row { display:flex; align-items:center; border-radius:5px; margin-bottom:5px; }
	.group {
		display:flex; justify-content:space-between; align-items:center;
		flex:1; min-width:0; width:100%; gap:10px; padding:12px 9px; margin:0;
		border:0; border-radius:5px; background:transparent;
		color:var(--text); text-align:left; font-size:13px; cursor:pointer;
	}
	.group:hover { background:#382e30; }
	.active { background:var(--accent); }
	small { color:var(--muted); flex-shrink:0; }
	.active small { color:white; }
	.menu { width:32px; flex-shrink:0; }
</style>