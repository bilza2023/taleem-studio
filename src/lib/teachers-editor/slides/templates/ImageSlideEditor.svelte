<script>
  import { createEventDispatcher } from "svelte";
  import ImportMedia from "../../components/ImportMedia.svelte";
  import { ContentTypes, LayoutType } from "taleem-core";

  const dispatch = createEventDispatcher();
  export let slide = {};
  export let slideIndex = -1;

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: imageIndex = data.findIndex((item) => item?.name === ContentTypes.IMAGE);
  $: imageItem = data[imageIndex];
  $: isSvg = typeof imageItem?.content === "string" && imageItem.content.toLowerCase().endsWith(".svg");

  function updateItem(patch) {
    if (!slide || imageIndex < 0) return;
    const updatedData = data.map((item, i) => i === imageIndex ? { ...item, ...patch } : item);
    dispatch("update", { ...slide, data: updatedData });
  }

  function updateLayout(event) {
    updateItem({ layout: event.currentTarget.value });
  }

  function requestImage() {
    dispatch("setMode", {
      targetType: "slide",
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
    <h2>Image Slide</h2>
    <p>Choose an image and configure its display layout.</p>
  </header>

  {#if imageItem}
    <section class="field-card">
      <div class="field-heading">
        <div>
          <span class="number">01</span>
          <strong>Image</strong>
        </div>
        <span class="hint">{imageItem.content || "No image selected"}</span>
      </div>

      <div class="controls">
        <ImportMedia src={imageItem.content} on:request={requestImage} />
        {#if isSvg}
          <a class="edit-svg" href={`/super/edit/svg?slug=${encodeURIComponent(imageItem.content)}`} target="_blank" rel="noopener noreferrer">
            ✏ Edit SVG ↗
          </a>
        {/if}
      </div>
    </section>

    <section class="field-card">
      <div class="field-heading">
        <div>
          <span class="number">02</span>
          <strong>Layout</strong>
        </div>
        <span class="hint">How the image fits the slide</span>
      </div>

      <select value={imageItem.layout ?? LayoutType.COVER} on:change={updateLayout}>
        <option value={LayoutType.COVER}>Cover</option>
        <option value={LayoutType.CONTAIN}>Fit / Contain</option>
      </select>
    </section>
  {:else}
    <p class="empty">No image field found in this slide.</p>
  {/if}
</div>

<style>
  .editor {
    width: 100%;
    max-width: 1100px;
    margin: auto;
    padding: 30px 32px;
    box-sizing: border-box;
    background: #171f2d;
    border: 1px solid #3b4c65;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  header {
    padding-bottom: 18px;
    border-bottom: 1px solid #35445b;
  }
  .eyebrow {
    color: #60a5fa;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 2px;
    margin-bottom: 9px;
  }
  h2 {
    margin: 0;
    color: #f1f5f9;
    font-size: 24px;
  }
  header p {
    margin: 7px 0 0;
    color: #94a3b8;
    font-size: 14px;
  }
  .field-card {
    padding: 20px;
    background: #202c3e;
    border: 1px solid #40516b;
    border-radius: 9px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .field-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .field-heading > div {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .number {
    color: #60a5fa;
    font-size: 12px;
    font-weight: 800;
  }
  .field-heading strong {
    color: #e2e8f0;
    font-size: 16px;
  }
  .hint {
    color: #8192aa;
    font-size: 12px;
    overflow-wrap: anywhere;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  select {
    width: 100%;
    padding: 13px 14px;
    background: #111a29;
    color: #f1f5f9;
    border: 1px solid #50627d;
    border-radius: 7px;
    font-size: 14px;
  }
  select:focus {
    outline: 1px solid #60a5fa;
  }
  .edit-svg {
    color: #72b7ff;
    text-decoration: none;
    border: 1px solid #50627d;
    border-radius: 6px;
    padding: 9px 12px;
    font-size: 13px;
  }
  .edit-svg:hover {
    background: #263b56;
  }
  .empty {
    color: #94a3b8;
    padding: 20px;
  }
</style>