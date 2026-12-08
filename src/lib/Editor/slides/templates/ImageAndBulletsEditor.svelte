
<script>
  import ImagePicker from "../components/ImagePicker.svelte";
  import { ContentType } from "$lib/taleem-player/enums";

  export let slide;
  export let runningTime = 0;
  export let onChange = () => {};

  const C = ContentType;
  const layouts = ["image-left", "image-right"];

  // Remove legacy title entries.
  $: if (slide?.data?.some(item => item.name === C.TITLE)) {
    slide = { ...slide, data: slide.data.filter(item => item.name !== C.TITLE) };
    onChange(slide);
  }

  $: imageItem = slide.data.find(item => item.name === C.IMAGE);
  $: bulletCount = slide.data.filter(item => item.name === C.BULLET).length;

  function update(patch) {
    slide = { ...slide, ...patch };
    onChange(slide);
  }

  function updateItem(index, patch) {
    update({
      data: slide.data.map((item, i) => i === index ? { ...item, ...patch } : item)
    });
  }

  function addBullet() {
    update({
      data: [...slide.data, {
        name: C.BULLET,
        content: "",
        showAt: slide.start ?? runningTime
      }]
    });
  }

  function removeBullet(index) {
    if (bulletCount <= 1) return;
    update({ data: slide.data.filter((_, i) => i !== index) });
  }

  function useImage(slug) {
    const index = slide.data.findIndex(item => item.name === C.IMAGE);
    if (index !== -1) updateItem(index, { content: slug });
  }

  function setShowAt(index) {
    updateItem(index, { showAt: runningTime });
  }
</script>

<div class="editor">
  <div class="toolbar">
    <label>Layout</label>
    <select value={slide.layout ?? "image-left"}
      on:change={e => update({ layout: e.currentTarget.value })}>
      {#each layouts as layout}
        <option value={layout}>{layout}</option>
      {/each}
    </select>
  </div>

  {#each slide.data as item, i}
    {#if item.name === C.IMAGE}
      <section class="item">
        <header>
          <strong>Image</strong>
          <div class="timing">
            <span>Show</span>
            <input class="time" type="number" min="0" step="0.1"
              value={item.showAt ?? slide.start ?? 0}
              on:input={e => updateItem(i, { showAt: Number(e.currentTarget.value) })}/>
            <button type="button" class="clock" title="Use Current Time"
              on:click={() => setShowAt(i)}>⏱</button>
          </div>
        </header>
        <ImagePicker value={item.content} onUse={useImage}/>
      </section>

    {:else if item.name === C.BULLET}
      <section class="item">
        <header>
          <strong>Bullet</strong>
          <div class="timing">
            <span>Show</span>
            <input class="time" type="number" min="0" step="0.1"
              value={item.showAt ?? slide.start ?? 0}
              on:input={e => updateItem(i, { showAt: Number(e.currentTarget.value) })}/>
            <button type="button" class="clock" title="Use Current Time"
              on:click={() => setShowAt(i)}>⏱</button>
            <button type="button" class="remove" disabled={bulletCount <= 1}
              on:click={() => removeBullet(i)}>Remove</button>
          </div>
        </header>

        <label>Bullet {slide.data.slice(0, i + 1).filter(x => x.name === C.BULLET).length}</label>
        <textarea rows="2" value={item.content}
          on:input={e => updateItem(i, { content: e.currentTarget.value })}></textarea>
      </section>
    {/if}
  {/each}

  <div class="actions">
    <button type="button" on:click={addBullet}>+ Bullet</button>
  </div>
</div>

<style>
  .editor{display:grid;gap:10px}
  .toolbar{display:grid;gap:5px}
  .item{padding:10px 12px;border:1px solid var(--theme-border);border-radius:6px;display:grid;gap:7px}
  header{display:flex;justify-content:space-between;align-items:center;gap:10px}
  header strong{font-size:14px}
  label,.timing{font-size:12px;color:var(--theme-text)}
  .timing{display:flex;align-items:center;gap:5px}
  input,textarea,select{box-sizing:border-box;background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:4px;padding:7px}
  textarea,select{width:100%}
  textarea{resize:vertical}
  .time{width:76px;min-width:76px;text-align:right;padding:3px 5px}
  button{padding:4px 8px;cursor:pointer}
  .clock{background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:3px}
  .remove{margin-left:5px}
  .remove:disabled{opacity:.35;cursor:not-allowed}
  .actions{display:flex;gap:8px}
  @media(max-width:600px){header{align-items:flex-start;flex-direction:column}.timing{width:100%}}
</style>
