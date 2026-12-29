<script>
	let { groups = [], busy = false, error = "", onSave = () => {} } = $props();

	let ordered = $state([]);
	$effect(() => { ordered = [...groups]; });

	function move(index, direction) {
		const target = index + direction;
		if (target < 0 || target >= ordered.length) return;
		const next = [...ordered];
		[next[index], next[target]] = [next[target], next[index]];
		ordered = next;
	}

	function submit(e) {
		e.preventDefault();
		if (!busy) onSave(ordered.map(g => g.slug));
	}
</script>

<form id="group-order-form" onsubmit={submit}>
	<p class="muted">Arrange Groups in syllabus order.</p>

	{#each ordered as group, index (group.slug)}
		<div class="row">
			<span class="number">{index + 1}</span>
			<div class="identity">
				<strong>{group.title}</strong>
				<small>{group.slug}</small>
			</div>
			<button type="button" aria-label="Move up" disabled={busy || index === 0}
				onclick={() => move(index, -1)}>↑</button>
			<button type="button" aria-label="Move down" disabled={busy || index === ordered.length - 1}
				onclick={() => move(index, 1)}>↓</button>
		</div>
	{/each}

	<button type="button" disabled={busy} onclick={() => ordered = [...groups]}>Reset order</button>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
</form>

<style>
	.row {
		display:flex; align-items:center; gap:9px; padding:12px;
		border:1px solid var(--border); background:var(--surface);
		border-radius:6px; margin-bottom:8px;
	}
	.identity { flex:1; min-width:0; display:flex; flex-direction:column; font-size:13px; }
	.number,small,.muted { color:var(--muted); font-size:12px; }
	button {
		width:auto; margin:0; padding:7px 10px; background:var(--surface);
		color:var(--text); border:1px solid var(--border);
		border-radius:5px; cursor:pointer;
	}
	button:disabled { opacity:.35; cursor:not-allowed; }
	.error { color:#f2a3aa; }
</style>