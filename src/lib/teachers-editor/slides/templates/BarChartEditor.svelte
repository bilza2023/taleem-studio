

<script>
  import { createEventDispatcher } from 'svelte';
 import { ContentTypes } from 'taleem-core';

  const dispatch = createEventDispatcher();
  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: chartIndex = data.findIndex(item => item?.name === ContentTypes.CHART);
  $: chartItem = data[chartIndex];
  $: bars = Array.isArray(chartItem?.content) ? chartItem.content : [];

  function updateBars(next) {
    if (!slide || chartIndex < 0) return;
    dispatch('update', {
      ...slide,
      data: data.map((item, i) => i === chartIndex ? { ...item, content: next } : item)
    });
  }

  function updateBar(index, patch) {
    updateBars(bars.map((bar, i) => i === index ? { ...bar, ...patch } : bar));
  }

  function addBar() {
    updateBars([...bars, { label: '', value: 0 }]);
  }

  function deleteBar(index) {
    if (bars.length <= 1) return;
    updateBars(bars.filter((_, i) => i !== index));
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Bar Chart</h2>
    <p>Present numerical information through clear, comparable bars.</p>
  </header>

  <div class="sequence-heading">
    <div>
      <span class="field-number">01</span>
      <strong>Chart Data</strong>
    </div>
    <span class="field-hint">{bars.length} bars</span>
  </div>

  {#if chartItem}
    {#each bars as bar, i (i)}
      <section class="field-card">
        <div class="field-heading">
          <div>
            <span class="field-number">{String(i + 1).padStart(2, '0')}</span>
            <label>Bar {i + 1}</label>
          </div>
          <button type="button" class="delete-button" disabled={bars.length <= 1} on:click={() => deleteBar(i)}>✕ Remove</button>
        </div>

        <div class="bar-fields">
          <label class="input-field">
            <span>Label</span>
            <input type="text" value={bar.label ?? ''} placeholder="Enter bar label..." on:input={e => updateBar(i, { label: e.currentTarget.value })}/>
          </label>

          <label class="input-field value-field">
            <span>Value</span>
            <input type="number" min="0" step="1" value={bar.value ?? 0} on:input={e => updateBar(i, { value: Math.max(0, Number(e.currentTarget.value) || 0) })}/>
          </label>
        </div>
      </section>
    {/each}

    <button type="button" class="add-button" on:click={addBar}>+ Add Bar</button>
  {:else}
    <div class="empty-state">Chart data is missing from this slide.</div>
  {/if}
</div>

<style>
  .editor{width:100%;max-width:1100px;min-height:70%;margin:auto;padding:36px;display:flex;flex-direction:column;gap:22px;box-sizing:border-box;background:#171f2d;border:1px solid #3b4c65;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.22)}
  .editor-header{padding-bottom:22px;border-bottom:1px solid #35445b}
  .eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:10px}
  h2{margin:0;color:#f1f5f9;font-size:26px;font-weight:700}
  .editor-header p{margin:8px 0 0;color:#94a3b8;font-size:14px}
  .sequence-heading,.sequence-heading>div{display:flex;align-items:center;gap:12px}
  .sequence-heading{justify-content:space-between;color:#e2e8f0}
  .sequence-heading strong{font-size:16px}
  .field-number{color:#60a5fa;font-size:12px;font-weight:800}
  .field-hint{color:#8192aa;font-size:12px}
  .field-card{padding:22px 24px;display:flex;flex-direction:column;gap:20px;background:#202c3e;border:1px solid #40516b;border-radius:11px;box-sizing:border-box}
  .field-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .field-heading>div{display:flex;align-items:center;gap:12px}
  .field-heading label{color:#e2e8f0;font-size:17px;font-weight:700}
  .bar-fields{display:flex;align-items:flex-start;gap:18px}
  .input-field{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;color:#cbd5e1;font-size:13px;font-weight:600}
  .value-field{flex:0 0 150px}
  input{width:100%;min-height:52px;padding:13px 16px;box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:8px;outline:none;font:inherit;font-size:16px}
  input:focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(96,165,250,.13)}
  button{cursor:pointer;padding:9px 13px;border:1px solid #50627d;border-radius:6px;font:inherit}
  button:disabled{opacity:.35;cursor:not-allowed}
  .delete-button{background:transparent;color:#fca5a5;font-size:12px}
  .add-button{align-self:flex-start;background:#263b56;color:#e2e8f0;border-color:#50627d;padding:11px 16px}
  .add-button:hover{background:#345174}
  .empty-state{padding:30px;color:#94a3b8;text-align:center;background:#202c3e;border:1px solid #40516b;border-radius:11px}
  @media(max-width:600px){.editor{padding:18px}.bar-fields{flex-direction:column}.value-field{flex:auto;width:100%}}
</style>
