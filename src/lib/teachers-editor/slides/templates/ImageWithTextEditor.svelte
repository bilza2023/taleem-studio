<script>
  import { createEventDispatcher } from 'svelte';
  import ImportMedia from '../../components/ImportMedia.svelte';
  import { ContentTypes } from 'taleem-core';
  const dispatch = createEventDispatcher();
  export let slide = {};
  export let slideIndex = -1;

  const C = ContentTypes;
  const layouts = [
    { value: 'text-top', label: 'Text on top' },
    { value: 'text-bottom', label: 'Text on bottom' }
  ];

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: titleIndex = data.findIndex(item => item?.name === C.TITLE);
  $: imageIndex = data.findIndex(item => item?.name === C.IMAGE);
  $: titleItem = data[titleIndex];
  $: imageItem = data[imageIndex];
  $: isSvg = typeof imageItem?.content === 'string' && imageItem.content.toLowerCase().endsWith('.svg');

  function updateItem(index, patch) {
    if (index < 0) return;
    const updatedData = data.map((item, i) => i === index ? { ...item, ...patch } : item);
    dispatch('update', { ...slide, data: updatedData });
  }

  function updateLayout(event) {
    dispatch('update', { ...slide, layout: event.currentTarget.value });
  }

  function requestImage() {
    dispatch('setMode', {
      targetType: 'slide',
      meta: {
        slideIndex,
        slideType: slide.type,
        itemIndex: imageIndex
      }
    });
  }
</script>

<div class="editor">
  <header>
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Image with Text</h2>
    <p>Combine an image with a heading.</p>
  </header>

  <section class="field-card">
    <div class="field-heading">
      <strong>Layout</strong>
      <span class="hint">Choose text position</span>
    </div>
    <select value={slide?.layout ?? 'text-top'} on:change={updateLayout}>
      {#each layouts as layout}
        <option value={layout.value}>{layout.label}</option>
      {/each}
    </select>
  </section>

  <section class="field-card">
    <div class="field-heading">
      <strong>Title</strong>
    </div>
    <textarea
      rows="2"
      value={titleItem?.content ?? ''}
      on:input={e => updateItem(titleIndex, { content: e.currentTarget.value })}
      placeholder="Enter slide title"
    ></textarea>
  </section>

  <section class="field-card">
    <div class="field-heading">
      <strong>Image</strong>
    </div>
    <div class="image-controls">
      <ImportMedia src={imageItem?.content ?? ''} on:request={requestImage} />
      {#if isSvg}
        <a class="edit-svg" href={`/super/edit/svg?slug=${encodeURIComponent(imageItem.content)}`} target="_blank" rel="noopener noreferrer">✏ Edit SVG ↗</a>
      {/if}
      <span class="hint">{imageItem?.content || 'No image selected'}</span>
    </div>
  </section>
</div>

<style>
  .editor{width:100%;max-width:1100px;margin:auto;padding:30px 32px;background:#171f2d;border:1px solid #3b4c65;border-radius:12px;display:flex;flex-direction:column;gap:18px;box-sizing:border-box}
  header{padding-bottom:18px;border-bottom:1px solid #35445b}
  .eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:9px}
  h2{margin:0;color:#f1f5f9;font-size:24px}
  header p{margin:7px 0 0;color:#94a3b8;font-size:14px}
  .field-card{padding:18px 20px;background:#202c3e;border:1px solid #40516b;border-radius:9px;display:flex;flex-direction:column;gap:14px}
  .field-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .field-heading strong{color:#e2e8f0;font-size:15px}
  .hint{color:#8192aa;font-size:12px;overflow-wrap:anywhere}
  select,textarea{width:100%;padding:12px;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:7px;font:inherit;box-sizing:border-box}
  textarea{resize:vertical;min-height:65px}
  .image-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .edit-svg{color:#72b7ff;text-decoration:none;border:1px solid #50627d;border-radius:6px;padding:8px 10px;font-size:12px}
  @media(max-width:650px){.editor{padding:18px}}
</style>