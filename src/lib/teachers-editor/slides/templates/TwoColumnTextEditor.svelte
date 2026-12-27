
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';

  const dispatch = createEventDispatcher();
  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: leftIndex = data.findIndex(item => item?.name === ContentTypes.LEFT);
  $: rightIndex = data.findIndex(item => item?.name === ContentTypes.RIGHT);
  $: leftItem = data[leftIndex];
  $: rightItem = data[rightIndex];

  function updateContent(index, value) {
    if (!slide) return;
    const updatedData = [...data];

    if (index < 0) {
      const name = leftIndex < 0 ? ContentTypes.LEFT : ContentTypes.RIGHT;
      updatedData.push({ name, content: value, showAt: slide.start ?? 0 });
    } else {
      updatedData[index] = { ...updatedData[index], content: value };
    }

    dispatch('update', { ...slide, data: updatedData });
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Two Column Text</h2>
    <p>Present two related ideas side by side.</p>
  </header>

  <div class="columns">
    <section class="field-card">
      <div class="field-heading">
        <div><span class="field-number">01</span><label>Left Column</label></div>
        <span class="field-hint">First section</span>
      </div>
      <textarea value={leftItem?.content ?? ''} placeholder="Enter left column text..." on:input={e => updateContent(leftIndex, e.currentTarget.value)}></textarea>
    </section>

    <section class="field-card">
      <div class="field-heading">
        <div><span class="field-number">02</span><label>Right Column</label></div>
        <span class="field-hint">Second section</span>
      </div>
      <textarea value={rightItem?.content ?? ''} placeholder="Enter right column text..." on:input={e => updateContent(rightIndex, e.currentTarget.value)}></textarea>
    </section>
  </div>
</div>

<style>
.editor{width:100%;max-width:1100px;min-height:70%;margin:auto;padding:36px;display:flex;flex-direction:column;gap:26px;box-sizing:border-box;background:#171f2d;border:1px solid #3b4c65;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.22)}
.editor-header{padding-bottom:22px;border-bottom:1px solid #35445b}
.eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:10px}
h2{margin:0;color:#f1f5f9;font-size:26px;font-weight:700}
.editor-header p{margin:8px 0 0;color:#94a3b8;font-size:14px}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:20px;flex:1}
.field-card{padding:22px;display:flex;flex-direction:column;gap:18px;background:#202c3e;border:1px solid #40516b;border-radius:11px;min-width:0}
.field-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
.field-heading>div{display:flex;align-items:center;gap:12px}
.field-number{color:#60a5fa;font-size:12px;font-weight:800}
.field-heading label{color:#e2e8f0;font-size:17px;font-weight:700}
.field-hint{color:#8192aa;font-size:12px}
textarea{width:100%;min-height:260px;flex:1;box-sizing:border-box;padding:16px 18px;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:8px;outline:none;font:inherit;font-size:16px;line-height:1.7;resize:vertical}
textarea:focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(96,165,250,.13)}
@media(max-width:700px){.editor{padding:18px}.columns{grid-template-columns:1fr}}
</style>
