
<script>
	let { groups = [], counts = {}, total = 0, value = "", onSelect } = $props();
</script>

<nav class="group-sidebar" aria-label="Course groups">
	<button
		class="item"
		class:active={!value}
		aria-pressed={!value}
		onclick={() => onSelect("")}
	>
		<span class="name">All lessons</span>
		<span class="count">{total}</span>
	</button>

	{#each groups as group (group.slug)}
		<button
			class="item"
			class:active={value === group.slug}
			aria-pressed={value === group.slug}
			onclick={() => onSelect(group.slug)}
		>
			<span class="name">{group.title ?? group.slug}</span>
			<span class="count">{counts[group.slug] ?? 0}</span>
		</button>
	{/each}
</nav>

<style>
	.group-sidebar {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 8px;
	}

	.item {
		all: unset;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		width: 100%;
		padding: 9px 11px;
		border-radius: 7px;
		cursor: pointer;
		color: var(--theme-text);
		font-size: .9rem;
		transition: background .15s, color .15s;
	}

	.item:hover {
		background: rgba(255,255,255,.06);
	}

	.item.active {
		background: #512f35;
		color: #f4dfe1;
		font-weight: 600;
		box-shadow: inset 3px 0 #bd7782;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.count {
		flex-shrink: 0;
		font-size: .72rem;
		color: var(--theme-muted);
		font-variant-numeric: tabular-nums;
	}

	.item.active .count {
		color: #e7b9bf;
	}

	.item:focus-visible {
		outline: 2px solid #bd7782;
		outline-offset: -2px;
	}
</style>
