
<script>
	const STATUSES = [
		{ value: "", label: "All" },
		{ value: "DRAFT", label: "📝 Draft" },
		{ value: "PUBLISHED", label: "✅ Published" },
		{ value: "ARCHIVED", label: "🗄️ Archived" }
	];

	let {
		search = "",
		status = "",
		tag = "",
		counts = { total: 0, status: {}, tags: {} },
		shown = 0,
		tagsList = {},
		onSearch,
		onStatus,
		onTag
	} = $props();

	let tagNames = $derived(Object.keys(tagsList));
</script>

<div class="filter-bar">
	<input
		type="search"
		placeholder="Search title or slug…"
		value={search}
		oninput={(e) => onSearch?.(e.currentTarget.value)}
		onkeydown={(e) => e.key === "Escape" && onSearch?.("")}
	/>

	<div class="group">
		{#each STATUSES as s (s.value)}
			<button
				type="button"
				class="chip"
				class:active={status === s.value}
				aria-pressed={status === s.value}
				onclick={() => onStatus?.(s.value)}
			>
				{s.label}
				<small>{s.value ? (counts.status[s.value] ?? 0) : counts.total}</small>
			</button>
		{/each}
	</div>

	{#if tagNames.length}
		<select
			class="tag-select"
			class:active={!!tag}
			value={tag}
			title={tag ? tagsList[tag] : "Filter by tag"}
			onchange={(e) => onTag?.(e.currentTarget.value)}
		>
			<option value="">🏷️ All tags</option>
			{#each tagNames as name (name)}
				<option value={name}>
					{name} ({counts.tags[name] ?? 0})
				</option>
			{/each}
		</select>
	{/if}

	<span class="shown">{shown} shown</span>
</div>

<style>
	.filter-bar {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 9px;
		margin: 0 0 12px;
		width: 100%;
	}

	input {
		flex: 1 1 220px;
		min-width: 180px;
		max-width: 420px;
		box-sizing: border-box;
		padding: 10px 13px;
		font: inherit;
		font-size: .9rem;
		color: var(--theme-text);
		background: var(--theme-panel);
		border: 1px solid var(--theme-border);
		border-radius: 7px;
		transition: border-color .15s, box-shadow .15s;
	}

	input:focus {
		outline: none;
		border-color: #5fa8ff;
		box-shadow: 0 0 0 2px rgba(95,168,255,.12);
	}

	input::placeholder {
		opacity: .55;
	}

	.group {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 7px;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		min-height: 36px;
		padding: 7px 12px;
		font: inherit;
		font-size: .85rem;
		color: var(--theme-text);
		background: transparent;
		border: 1px solid var(--theme-border);
		border-radius: 999px;
		cursor: pointer;
		white-space: nowrap;
		transition: background .15s, border-color .15s;
	}

	.chip small {
		opacity: .65;
		font-size: .72rem;
		font-variant-numeric: tabular-nums;
	}

	.chip:hover {
		border-color: #5fa8ff;
	}

	.chip.active {
		background: rgba(95,168,255,.16);
		border-color: #5fa8ff;
		color: var(--theme-text);
	}

	.tag-select {
		width: auto;
		min-width: 155px;
		max-width: 220px;
		margin: 0;
		padding: 8px 12px;
		min-height: 36px;
		font: inherit;
		font-size: .85rem;
		color: var(--theme-text);
		background: var(--theme-panel);
		border: 1px solid var(--theme-border);
		border-radius: 999px;
		cursor: pointer;
	}

	.tag-select:hover,
	.tag-select:focus {
		outline: none;
		border-color: #5fa8ff;
	}

	.tag-select.active {
		border-color: #e3b341;
		background-color: rgba(227,179,65,.12);
	}

	.tag-select option {
		color: var(--theme-text);
		background: var(--theme-panel);
	}

	.shown {
		margin-left: auto;
		color: var(--theme-text);
		opacity: .65;
		font-size: .8rem;
		white-space: nowrap;
	}

	@media(max-width:900px) {
		input {
			max-width: none;
			flex-basis: 100%;
		}
	}

	@media(max-width:550px) {
		.filter-bar {
			gap: 8px;
		}

		.group {
			width: 100%;
			gap: 6px;
		}

		.chip {
			flex: 1;
			padding: 7px 8px;
			font-size: .78rem;
		}

		.tag-select {
			flex: 1;
			max-width: none;
		}

		.shown {
			margin-left: auto;
		}
	}
</style>
