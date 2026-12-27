<script>
  import { createEventDispatcher } from 'svelte';
  import ImportMedia from '../../components/ImportMedia.svelte';
  import { ContentTypes } from 'taleem-core';

  const dispatch = createEventDispatcher();
  export let slide = {};
  export let slideIndex = -1;

  const lineTypes = ['heading', 'text', 'math'];
  const sidePanelTypes = [ContentTypes.TEXT, ContentTypes.MATH, ContentTypes.IMAGE];

  let spOpen = new Set();

  $: data = Array.isArray(slide?.data) ? slide.data : [];

  function emitUpdate(updatedData) {
    dispatch('update', { ...slide, data: updatedData });
  }

  function addLine(name, index = data.length) {
    const lines = [...data];
    lines.splice(index, 0, { name, content: '', spItems: [] });
    emitUpdate(lines);
    spOpen = new Set([...spOpen].map(i => i >= index ? i + 1 : i));
  }

  function updateLine(index, patch) {
    emitUpdate(data.map((line, i) => i === index ? { ...line, ...patch } : line));
  }

  function moveLine(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= data.length) return;

    const lines = [...data];
    [lines[index], lines[target]] = [lines[target], lines[index]];
    emitUpdate(lines);

    const next = new Set(spOpen);
    const wasOpen = next.has(index);
    const targetWasOpen = next.has(target);
    next.delete(index);
    next.delete(target);
    if (wasOpen) next.add(target);
    if (targetWasOpen) next.add(index);
    spOpen = next;
  }

  function deleteLine(index) {
    if (data.length <= 1) return;

    emitUpdate(data.filter((_, i) => i !== index));
    spOpen = new Set([...spOpen].filter(i => i !== index).map(i => i > index ? i - 1 : i));
  }

  function toggleSp(index) {
    const next = new Set(spOpen);
    next.has(index) ? next.delete(index) : next.add(index);
    spOpen = next;
  }

  function updateSpItem(lineIndex, itemIndex, patch) {
    updateLine(lineIndex, {
      spItems: (data[lineIndex]?.spItems ?? []).map((item, i) =>
        i === itemIndex ? { ...item, ...patch } : item
      )
    });
  }

  function addSpItem(lineIndex, name) {
    const items = data[lineIndex]?.spItems ?? [];
    updateLine(lineIndex, {
      spItems: [...items, { name, content: '' }]
    });
  }

  function deleteSpItem(lineIndex, itemIndex) {
    const items = data[lineIndex]?.spItems ?? [];
    updateLine(lineIndex, {
      spItems: items.filter((_, i) => i !== itemIndex)
    });
  }

  function requestSpImage(lineIndex, itemIndex) {
    dispatch('setMode', {
      targetType: 'slide',
      meta: {
        slideIndex,
        slideType: slide.type,
        itemIndex: lineIndex,
        spItemIndex: itemIndex
      }
    });
  }
</script>

<div class="editor">
  <header>
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Equation</h2>
    <p>Build equations line by line with supporting text, mathematics and images.</p>
  </header>

  <div class="sequence-heading">
    <strong>Equation Sequence</strong>
    <span>{data.length} lines</span>
  </div>

  {#each data as line, i (i)}
    <section class="eq-line">
      <div class="line-header">
        <div class="line-title">
          <span class="number">{String(i + 1).padStart(2, '0')}</span>
          <select value={line.name} on:change={e => updateLine(i, { name: e.currentTarget.value })}>
            {#each lineTypes as type}
              <option value={type}>{type}</option>
            {/each}
          </select>
        </div>

        <div class="line-actions">
          <button type="button" class="move" title="Move up" disabled={i === 0} on:click={() => moveLine(i, -1)}>↑</button>
          <button type="button" class="move" title="Move down" disabled={i === data.length - 1} on:click={() => moveLine(i, 1)}>↓</button>
          <button type="button" on:click={() => addLine(line.name, i)}>+ Before</button>
          <button type="button" on:click={() => addLine(line.name, i + 1)}>+ After</button>
          <button type="button" class="delete" title="Delete line" disabled={data.length <= 1} on:click={() => deleteLine(i)}>✕</button>
        </div>
      </div>

      <label class="content-field">
        {line.name === 'math' ? 'Mathematical expression' : line.name === 'heading' ? 'Heading' : 'Text content'}
        <textarea rows="2" value={line.content ?? ''} placeholder="Enter equation or line content..."
          on:input={e => updateLine(i, { content: e.currentTarget.value })}></textarea>
      </label>

      <div class="line-footer">
        <button type="button" class="side-label" on:click={() => toggleSp(i)}>
          <span>{spOpen.has(i) ? '▾' : '▸'}</span>
          Side Panel
          <span class="item-count">{line.spItems?.length ?? 0} items</span>
        </button>
      </div>

      {#if spOpen.has(i)}
        <div class="side-panel">
          {#if (line.spItems ?? []).length > 0}
            {#each line.spItems ?? [] as item, j (j)}
              <div class="side-item">
                <div class="side-item-header">
                  <strong>Item {String(j + 1).padStart(2, '0')}</strong>
                  <button type="button" class="delete" title="Remove item" on:click={() => deleteSpItem(i, j)}>✕</button>
                </div>

                <div class="side-item-content">
                  <select value={item.name} on:change={e => updateSpItem(i, j, { name: e.currentTarget.value, content: '' })}>
                    {#each sidePanelTypes as type}
                      <option value={type}>{type}</option>
                    {/each}
                  </select>

                  {#if item.name === ContentTypes.IMAGE}
                    <div class="side-image">
                      <ImportMedia src={item.content ?? ''} on:request={() => requestSpImage(i, j)} />
                    </div>
                  {:else}
                    <input class="side-content" value={item.content ?? ''}
                      placeholder={item.name === ContentTypes.MATH ? 'Enter mathematical content...' : 'Enter supporting text...'}
                      on:input={e => updateSpItem(i, j, { content: e.currentTarget.value })}/>
                  {/if}
                </div>
              </div>
            {/each}
          {:else}
            <div class="empty-panel">No supporting items yet. Add text, mathematics or an image below.</div>
          {/if}

          <div class="side-actions">
            <strong>Add supporting item:</strong>
            <div class="add-buttons">
              {#each sidePanelTypes as type}
                <button type="button" on:click={() => addSpItem(i, type)}>+ {type}</button>
              {/each}
            </div>
          </div>
        </div>
      {/if}
    </section>
  {/each}

  <div class="add-lines">
    <strong>Add equation line</strong>
    <div class="add-buttons">
      {#each lineTypes as type}
        <button type="button" on:click={() => addLine(type)}>+ {type}</button>
      {/each}
    </div>
  </div>
</div>

<style>
.editor{width:100%;max-width:1100px;margin:auto;padding:30px 32px;background:#171f2d;border:1px solid #3b4c65;border-radius:12px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box}
header{padding-bottom:18px;border-bottom:1px solid #35445b}
.eyebrow{margin-bottom:9px;color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px}
h2{margin:0;color:#f1f5f9;font-size:24px}
header p{margin:7px 0 0;color:#94a3b8;font-size:14px;line-height:1.5}
.sequence-heading{display:flex;justify-content:space-between;align-items:center;color:#e2e8f0;font-size:14px}
.sequence-heading span{color:#8192aa;font-size:12px}
.eq-line{padding:16px 18px;background:#202c3e;border:1px solid #40516b;border-radius:9px;display:flex;flex-direction:column;gap:14px}
.line-header,.line-title,.line-actions,.line-footer{display:flex;align-items:center;gap:8px}
.line-header{justify-content:space-between;flex-wrap:wrap}
.line-title{gap:10px}
.line-title select{width:110px}
.number{color:#60a5fa;font-size:12px;font-weight:800}
.line-actions{gap:5px;flex-wrap:wrap}
button{padding:8px 11px;background:#263b56;color:#e2e8f0;border:1px solid #50627d;border-radius:5px;cursor:pointer;font-size:12px}
button:hover{background:#345174}
button:disabled{opacity:.3;cursor:not-allowed}
.move{padding:5px 10px;font-size:16px}
.delete{padding:5px 9px;background:transparent;color:#fca5a5;border-color:#50627d}
.content-field{display:grid;gap:7px;color:#cbd5e1;font-size:12px}
textarea,input,select{box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:7px;padding:11px;font:inherit}
textarea{width:100%;min-height:65px;resize:vertical;line-height:1.5;font-family:inherit}
select{padding:8px 10px;cursor:pointer}
.line-footer{padding-top:2px}
.side-label{display:flex;align-items:center;gap:8px;background:transparent;border:0;padding:5px 0;color:#bfdbfe;font-weight:700}
.side-label:hover{background:transparent;color:#60a5fa}
.item-count{color:#8192aa;font-size:11px;font-weight:400}
.side-panel{display:flex;flex-direction:column;gap:12px;padding:14px;background:#171f2d;border:1px solid #40516b;border-radius:8px}
.side-item{padding:12px;background:#202c3e;border:1px solid #40516b;border-radius:7px;display:flex;flex-direction:column;gap:10px}
.side-item-header{display:flex;align-items:center;justify-content:space-between;color:#cbd5e1;font-size:12px}
.side-item-content{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}
.side-item-content select{width:100px;flex-shrink:0}
.side-content{flex:1;min-width:150px;width:100%}
.side-image{flex:1;min-width:180px;display:flex;align-items:center}
.empty-panel{padding:18px;text-align:center;color:#8192aa;font-size:12px;background:#111a29;border:1px dashed #40516b;border-radius:6px}
.side-actions{display:flex;flex-direction:column;gap:9px;padding-top:12px;border-top:1px solid #35445b;color:#cbd5e1;font-size:12px}
.add-buttons{display:flex;flex-wrap:wrap;gap:8px}
.add-lines{display:flex;flex-direction:column;gap:10px;padding:16px 18px;background:#202c3e;border:1px dashed #50627d;border-radius:9px;color:#e2e8f0;font-size:13px}
@media(max-width:650px){.editor{padding:18px}.eq-line{padding:13px}.line-header{align-items:flex-start}.line-actions{width:100%}.side-item-content{flex-direction:column}.side-item-content select{width:100%}}
</style>