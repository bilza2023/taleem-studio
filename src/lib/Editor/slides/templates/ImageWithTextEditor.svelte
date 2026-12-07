<script>
  import { ContentType } from "$lib/taleem-player/enums";

  export let slide;
  export let onChange = () => {};

  const C = ContentType;
  const layouts = ["text-top", "text-bottom"];

  function update(patch) {
    const next = { ...slide, ...patch };
    slide = next;
    onChange(next);
  }

  function updateItem(index, patch) {
    const data = slide.data.map((item, i) => i === index ? { ...item, ...patch } : item);
    update({ data });
  }

  function addItem(name) {
    if (slide.data.some(item => item.name === name)) return;
    update({ data: [...slide.data, { name, content: "", showAt: slide.start ?? 0 }] });
  }

  function removeItem(index) {
    update({ data: slide.data.filter((_, i) => i !== index) });
  }

  function has(name) {
    return slide.data.some(item => item.name === name);
  }
</script>

<div class="editor">
  <div class="toolbar">
    <label>Layout</label>
    <select value={slide.layout ?? "text-top"} on:change={e => update({ layout: e.currentTarget.value })}>
      {#each layouts as layout}
        <option value={layout}>{layout}</option>
      {/each}
    </select>
  </div>

  {#each slide.data as item, i}
    <section class="item">
      <header>
        <strong>{item.name}</strong>
        <button type="button" on:click={() => removeItem(i)}>Remove</button>
      </header>

      {#if item.name === C.IMAGE}
        <label>Image path</label>
        <input value={item.content} placeholder="e.g. taleem.webp" on:input={e => updateItem(i, { content: e.currentTarget.value })} />
      {:else}
        <label>{item.name === C.TITLE ? "Title" : "Caption"}</label>
        <textarea rows="2" value={item.content} on:input={e => updateItem(i, { content: e.currentTarget.value })}></textarea>
      {/if}

      <label>Show at (seconds)</label>
      <input type="number" min="0" value={item.showAt ?? slide.start ?? 0} on:input={e => updateItem(i, { showAt: Number(e.currentTarget.value) })} />
    </section>
  {/each}

  <div class="actions">
    {#if !has(C.TITLE)}
      <button type="button" on:click={() => addItem(C.TITLE)}>+ Title</button>
    {/if}
    {#if !has(C.IMAGE)}
      <button type="button" on:click={() => addItem(C.IMAGE)}>+ Image</button>
    {/if}
    {#if !has(C.CAPTION)}
      <button type="button" on:click={() => addItem(C.CAPTION)}>+ Caption</button>
    {/if}
  </div>
</div>

<style>
  .editor { display: grid; gap: 12px; }
  .toolbar, .item { display: grid; gap: 8px; }
  .item { padding: 12px; border: 1px solid #444; border-radius: 8px; }
  header { display: flex; justify-content: space-between; align-items: center; }
  label { font-size: 0.85rem; opacity: 0.8; }
  input, textarea, select { width: 100%; box-sizing: border-box; padding: 8px; }
  button { padding: 6px 10px; cursor: pointer; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
</style>