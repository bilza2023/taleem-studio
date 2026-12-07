
<script>
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;

	$: tableItem = slide.data.find(item => item.name === ContentType.TABLE);
	$: table = tableItem?.content ?? [];

	function updateCell(rowIndex, colIndex, value) {
		table[rowIndex][colIndex] = value;
		slide.data = [...slide.data];
	}

	function addRow() {
		const columns = table[0]?.length ?? 2;
		tableItem.content = [...table, Array(columns).fill("")];
		slide.data = [...slide.data];
	}

	function deleteRow(index) {
		if (table.length <= 1) return;
		tableItem.content = table.filter((_, i) => i !== index);
		slide.data = [...slide.data];
	}

	function addColumn() {
		tableItem.content = table.map(row => [...row, ""]);
		slide.data = [...slide.data];
	}

	function deleteColumn(index) {
		if ((table[0]?.length ?? 0) <= 1) return;
		tableItem.content = table.map(row => row.filter((_, i) => i !== index));
		slide.data = [...slide.data];
	}
</script>

{#if tableItem}
	<div class="toolbar">
		<button type="button" on:click={addRow}>+ Row</button>
		<button type="button" on:click={addColumn}>+ Column</button>
	</div>

	<table>
		<tbody>
			{#each table as row, r}
				<tr>
					{#each row as cell, c}
						<td>
							<input value={cell} on:input={e => updateCell(r, c, e.target.value)}/>
						</td>
					{/each}
					<td class="action">
						<button type="button" on:click={() => deleteRow(r)}>✖</button>
					</td>
				</tr>
			{/each}
			<tr>
				{#each table[0] ?? [] as _, c}
					<td class="action">
						<button type="button" on:click={() => deleteColumn(c)}>✖</button>
					</td>
				{/each}
				<td></td>
			</tr>
		</tbody>
	</table>
{/if}

<style>
	.toolbar{margin-bottom:12px;display:flex;gap:10px}table{width:100%;border-collapse:collapse}td{border:1px solid var(--theme-border);padding:0}input{width:100%;border:none;padding:8px;box-sizing:border-box;background:transparent;color:var(--theme-text);font:inherit}.action{width:42px;text-align:center}button{padding:4px 8px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
</style>