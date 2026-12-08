
<script>
  import ImagePicker from "../components/ImagePicker.svelte";
  import { ContentType } from "$lib/taleem-player/enums";

  export let slide;
  export let runningTime = 0;
  export let onChange = () => {};

  const C = ContentType;
  const layouts = ["text-top", "text-bottom"];

  function update(patch) {
    const next = { ...slide, ...patch };
    slide = next;
    onChange(next);
  }

  function updateItem(index, patch) {
    update({ data: slide.data.map((item, i) => i === index ? { ...item, ...patch } : item) });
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

  function useImage(index, slug) {
    updateItem(index, { content: slug });
  }

  function setShowAt(index) {
    updateItem(index, { showAt: runningTime });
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
        <div class="item-controls">
          <span class="show-label">Show</span>
          <input class="time" type="number" min="0" step="0.1"
            value={item.showAt ?? slide.start ?? 0}
            on:input={e => updateItem(i, { showAt: Number(e.currentTarget.value) })}/>
          <button type="button" class="time-button" title="Use Current Time" on:click={() => setShowAt(i)}>⏱</button>
          <button type="button" class="remove" on:click={() => removeItem(i)}>Remove</button>
        </div>
      </header>

      {#if item.name === C.IMAGE}
        <ImagePicker value={item.content} onUse={slug => useImage(i, slug)}/>
      {:else}
        <label>{item.name === C.TITLE ? "Title" : "Caption"}</label>
        <textarea rows="2" value={item.content}
          on:input={e => updateItem(i, { content: e.currentTarget.value })}></textarea>
      {/if}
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
  .editor{display:grid;gap:10px}
  .toolbar{display:grid;gap:5px}
  .item{padding:10px 12px;border:1px solid var(--theme-border);border-radius:6px;display:grid;gap:7px}
  header{display:flex;justify-content:space-between;align-items:center;gap:10px}
  header strong{font-size:14px;text-transform:none}
  .item-controls{display:flex;align-items:center;gap:5px}
  label,.show-label{font-size:12px;color:var(--theme-text);opacity:.8}
  .time{width:76px;min-width:76px;padding:3px 5px;text-align:right;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
  select,textarea{width:100%;box-sizing:border-box;padding:7px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:4px;color:var(--theme-text)}
  textarea{resize:vertical}
  button{padding:4px 8px;cursor:pointer}
  .time-button{background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
  .remove{margin-left:5px}
  .actions{display:flex;flex-wrap:wrap;gap:8px}
  @media(max-width:600px){header{align-items:flex-start;flex-direction:column}.item-controls{width:100%}}
</style>
