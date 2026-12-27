
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';
  const dispatch = createEventDispatcher();
  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: tableIndex = data.findIndex(item => item?.name === ContentTypes.TABLE);
  $: tableItem = data[tableIndex];
  $: table = Array.isArray(tableItem?.content) ? tableItem.content : [];

  function updateTable(next) {
    if (tableIndex < 0) return;
    dispatch('update', {
      ...slide,
      data: data.map((item, i) => i === tableIndex ? { ...item, content: next } : item)
    });
  }

  function updateCell(rowIndex, colIndex, value) {
    updateTable(table.map((row, r) =>
      r === rowIndex ? row.map((cell, c) => c === colIndex ? value : cell) : row
    ));
  }

  function addRow() {
    updateTable([...table, Array(table[0]?.length ?? 2).fill('')]);
  }

  function deleteRow(index) {
    if (table.length <= 1) return;
    updateTable(table.filter((_, i) => i !== index));
  }

  function addColumn() {
    updateTable(table.map(row => [...row, '']));
  }

  function deleteColumn(index) {
    if ((table[0]?.length ?? 0) <= 1) return;
    updateTable(table.map(row => row.filter((_, i) => i !== index)));
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Table</h2>
    <p>Organize information into rows and columns.</p>
  </header>

  {#if tableItem}
    <div class="table-heading">
      <div>
        <span class="field-number">01</span>
        <strong>Table Data</strong>
      </div>
      <span class="field-hint">{table.length} rows · {table[0]?.length ?? 0} columns</span>
    </div>

    <div class="toolbar">
      <button type="button" on:click={addRow}>+ Add Row</button>
      <button type="button" on:click={addColumn}>+ Add Column</button>
    </div>

    <div class="table-scroll">
      <table>
        <tbody>
          {#each table as row, r}
            <tr>
              {#each row as cell, c}
                <td class:header-cell={r === 0}>
                  <input
                    value={cell ?? ''}
                    placeholder={r === 0 ? `Header ${c + 1}` : 'Enter value...'}
                    on:input={e => updateCell(r, c, e.currentTarget.value)}
                  />
                </td>
              {/each}
              <td class="action-cell">
                <button type="button" disabled={table.length <= 1} title="Delete row" on:click={() => deleteRow(r)}>✕</button>
              </td>
            </tr>
          {/each}

          <tr class="column-actions">
            {#each table[0] ?? [] as _, c}
              <td>
                <button type="button" disabled={(table[0]?.length ?? 0) <= 1} title="Delete column" on:click={() => deleteColumn(c)}>✕ Column {c + 1}</button>
              </td>
            {/each}
            <td></td>
          </tr>
        </tbody>
      </table>
    </div>
  {:else}
    <div class="empty-state">Table data is missing from this slide.</div>
  {/if}
</div>

<style>
.editor{width:100%;max-width:1100px;min-height:70%;margin:auto;padding:36px;display:flex;flex-direction:column;gap:22px;box-sizing:border-box;background:#171f2d;border:1px solid #3b4c65;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.22)}
.editor-header{padding-bottom:22px;border-bottom:1px solid #35445b}
.eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:10px}
h2{margin:0;color:#f1f5f9;font-size:26px;font-weight:700}
.editor-header p{margin:8px 0 0;color:#94a3b8;font-size:14px}
.table-heading,.table-heading>div{display:flex;align-items:center;gap:12px}
.table-heading{justify-content:space-between;color:#e2e8f0}
.table-heading strong{font-size:16px}
.field-number{color:#60a5fa;font-size:12px;font-weight:800}
.field-hint{color:#8192aa;font-size:12px}
.toolbar{display:flex;gap:10px;flex-wrap:wrap}
button{padding:9px 13px;background:#263b56;color:#e2e8f0;border:1px solid #50627d;border-radius:6px;cursor:pointer;font:inherit;font-size:12px}
button:hover{background:#345174}
button:disabled{opacity:.3;cursor:not-allowed}
.table-scroll{width:100%;overflow-x:auto;background:#202c3e;border:1px solid #40516b;border-radius:10px}
table{width:100%;border-collapse:collapse;min-width:400px}
td{padding:7px;border:1px solid #40516b}
td.header-cell{background:#263b56}
input{width:100%;min-width:90px;box-sizing:border-box;padding:12px;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:5px;outline:none;font:inherit}
.header-cell input{font-weight:700;color:#bfdbfe}
input:focus{border-color:#60a5fa;box-shadow:0 0 0 2px rgba(96,165,250,.13)}
.action-cell{width:45px;text-align:center}
.action-cell button{background:transparent;color:#fca5a5;padding:7px}
.column-actions td{text-align:center;background:#171f2d}
.column-actions button{background:transparent;color:#fca5a5;border-color:#40516b}
.empty-state{padding:30px;color:#94a3b8;text-align:center;background:#202c3e;border:1px solid #40516b;border-radius:11px}
@media(max-width:650px){.editor{padding:18px}}
</style>
