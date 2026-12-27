
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';
  const dispatch = createEventDispatcher();
  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: progressIndex = data.findIndex(item => item?.name === ContentTypes.PROGRESS);
  $: progressItem = data[progressIndex];
  $: content = progressItem?.content ?? {};

  function update(property, value) {
    if (progressIndex < 0) return;
    const updatedData = data.map((item, i) =>
      i === progressIndex ? { ...item, content: { ...item.content, [property]: value } } : item
    );
    dispatch('update', { ...slide, data: updatedData });
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Progress Bar</h2>
    <p>Show a progress value with a label and percentage.</p>
  </header>

  {#if progressItem}
    <section class="field-card">
      <div class="field-heading">
        <span class="field-number">01</span>
        <label>Progress Label</label>
      </div>
      <input type="text" value={content.label ?? ''} placeholder="Enter progress label..." on:input={e => update('label', e.currentTarget.value)}/>
    </section>

    <section class="field-card">
      <div class="field-heading">
        <span class="field-number">02</span>
        <label>Progress Value ({content.value ?? 0}%)</label>
      </div>
      <input type="number" min="0" max="100" step="1" value={content.value ?? 0} on:input={e => update('value', Math.max(0, Math.min(100, Number(e.currentTarget.value) || 0)))}/>
    </section>
  {:else}
    <div class="empty-state">Progress data is missing from this slide.</div>
  {/if}
</div>

<style>
.editor{width:100%;max-width:1100px;min-height:70%;margin:auto;padding:36px;display:flex;flex-direction:column;gap:22px;box-sizing:border-box;background:#171f2d;border:1px solid #3b4c65;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.22)}
.editor-header{padding-bottom:22px;border-bottom:1px solid #35445b}
.eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:10px}
h2{margin:0;color:#f1f5f9;font-size:26px}
.editor-header p{margin:8px 0 0;color:#94a3b8;font-size:14px}
.field-card{padding:22px 24px;display:flex;flex-direction:column;gap:18px;background:#202c3e;border:1px solid #40516b;border-radius:11px}
.field-heading{display:flex;align-items:center;gap:12px}
.field-heading label{color:#e2e8f0;font-size:16px;font-weight:700}
.field-number{color:#60a5fa;font-size:12px;font-weight:800}
input{width:100%;min-height:52px;padding:13px 16px;box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:8px;outline:none;font:inherit;font-size:16px}
input:focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(96,165,250,.13)}
.empty-state{padding:30px;color:#94a3b8;text-align:center;background:#202c3e;border:1px solid #40516b;border-radius:11px}
@media(max-width:600px){.editor{padding:18px}}
</style>
