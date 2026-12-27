<script>
  import { createEventDispatcher } from 'svelte';
  import ImportMedia from '../../components/ImportMedia.svelte';
  import { ContentTypes } from 'taleem-core';

  const dispatch = createEventDispatcher();
  export let slide = {};
  export let slideIndex = -1;

  $: data = Array.isArray(slide?.data) ? slide.data : [];

  function normalize(content) {
    if (typeof content === 'string') return { image: content, caption: '' };
    return { image: '', caption: '', ...(content ?? {}) };
  }

  function emitUpdate(updatedData) {
    dispatch('update', { ...slide, data: updatedData });
  }

  function requestImage(itemIndex) {
    dispatch('setMode', {
      targetType: 'slide',
      meta: {
        slideIndex,
        slideType: slide.type,
        itemIndex
      }
    });
  }

  function addItem() {
    emitUpdate([...data, {
      name: ContentTypes.ITEM,
      content: { image: '', caption: '' }
    }]);
  }

  function deleteItem(index) {
    if (data.length <= 1) return;
    emitUpdate(data.filter((_, i) => i !== index));
  }

  function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= data.length) return;
    const updated = [...data];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    emitUpdate(updated);
  }

  function updateCaption(index, value) {
    emitUpdate(data.map((item, i) => i === index
      ? { ...item, content: { ...normalize(item.content), caption: value } }
      : item
    ));
  }
</script>

<div class="editor">
  <header>
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Image Grid</h2>
    <p>Build a collection of images with captions.</p>
  </header>

  <div class="sequence-heading">
    <strong>Image Collection</strong>
    <span>{data.length} images</span>
  </div>

  {#each data as item, i (i)}
    <section class="item">
      <div class="item-header">
        <div class="item-title">
          <span class="number">{String(i + 1).padStart(2, '0')}</span>
          <strong>Image</strong>
        </div>
        <div class="item-actions">
          <button type="button" class="move" title="Move up" disabled={i === 0} on:click={() => moveItem(i, -1)}>↑</button>
          <button type="button" class="move" title="Move down" disabled={i === data.length - 1} on:click={() => moveItem(i, 1)}>↓</button>
          <button type="button" class="delete" title="Delete image" disabled={data.length <= 1} on:click={() => deleteItem(i)}>✕</button>
        </div>
      </div>

      <div class="image-editor">
        <ImportMedia src={normalize(item.content).image} on:request={() => requestImage(i)} />
      </div>

      <label class="caption-field">
        Caption
        <input value={normalize(item.content).caption} placeholder="Enter image caption..." on:input={e => updateCaption(i, e.currentTarget.value)}/>
      </label>
    </section>
  {/each}

  <div class="add-section">
    <button type="button" class="add-button" on:click={addItem}>+ Add Image</button>
  </div>
</div>

<style>
.editor{width:100%;max-width:1100px;margin:auto;padding:30px 32px;background:#171f2d;border:1px solid #3b4c65;border-radius:12px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box}
header{padding-bottom:18px;border-bottom:1px solid #35445b}
.eyebrow{margin-bottom:9px;color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px}
h2{margin:0;color:#f1f5f9;font-size:24px}
header p{margin:7px 0 0;color:#94a3b8;font-size:14px}
.sequence-heading{display:flex;justify-content:space-between;align-items:center;color:#e2e8f0;font-size:14px}
.sequence-heading span{color:#8192aa;font-size:12px}
.item{padding:16px 18px;background:#202c3e;border:1px solid #40516b;border-radius:9px;display:flex;flex-direction:column;gap:14px}
.item-header,.item-title{display:flex;align-items:center;gap:10px}
.item-header{justify-content:space-between}
.item-title strong{color:#e2e8f0;font-size:14px;text-transform:capitalize}
.number{color:#60a5fa;font-size:12px;font-weight:800}
button{padding:8px 11px;background:#263b56;color:#e2e8f0;border:1px solid #50627d;border-radius:5px;cursor:pointer}
button:hover{background:#345174}
button:disabled{opacity:.3;cursor:not-allowed}
.item-actions{display:flex;align-items:center;gap:5px}
.move{padding:5px 10px;font-size:16px}
.delete{padding:5px 9px;background:transparent;color:#fca5a5;border-color:#50627d}
.image-editor{display:flex;align-items:center;gap:10px}
.caption-field{flex:1;min-width:0;display:grid;gap:7px;color:#cbd5e1;font-size:12px}
input{box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:7px;padding:11px;font:inherit}
.caption-field input{width:100%}
.add-section{display:grid;gap:8px;padding:0 4px 5px}
.add-button{justify-self:start;padding:8px 11px;background:#263b56;color:#e2e8f0;border:1px solid #50627d;border-radius:5px;cursor:pointer}
@media(max-width:650px){.editor{padding:18px}.item{padding:13px}}
</style>