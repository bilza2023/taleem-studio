<script>
  import { ContentType } from "$lib/taleem-player/enums";

  export let slide;
  export let onChange = () => {};

  const C = ContentType;

  function updateItem(name, patch) {
    const index = slide.data.findIndex(item => item.name === name);
    const data = [...slide.data];

    if (index === -1) data.push({ name, content: "", showAt: slide.start ?? 0, ...patch });
    else data[index] = { ...data[index], ...patch };

    const next = { ...slide, data };
    slide = next;
    onChange(next);
  }

  function getItem(name) {
    return slide.data.find(item => item.name === name) ?? {
      name, content: "", showAt: slide.start ?? 0
    };
  }

  function removeItem(name) {
    const next = { ...slide, data: slide.data.filter(item => item.name !== name) };
    slide = next;
    onChange(next);
  }
</script>

<div class="editor">
  {#each [C.TITLE, C.TEXT] as name}
    {@const item = getItem(name)}
    <section class="item">
      <header>
        <strong>{name === C.TITLE ? "Title" : "Text"}</strong>
        <button type="button" on:click={() => removeItem(name)}>Remove</button>
      </header>

      <textarea
        rows={name === C.TITLE ? 2 : 5}
        placeholder={name === C.TITLE ? "Enter slide title" : "Enter slide text"}
        value={item.content}
        on:input={e => updateItem(name, { content: e.currentTarget.value })}
      ></textarea>

      <label>Show at (seconds)</label>
      <input
        type="number"
        min="0"
        value={item.showAt}
        on:input={e => updateItem(name, { showAt: Number(e.currentTarget.value) })}
      />
    </section>
  {/each}

  <div class="actions">
    {#each [C.TITLE, C.TEXT] as name}
      {#if !slide.data.some(item => item.name === name)}
        <button type="button" on:click={() => updateItem(name, {})}>+ {name}</button>
      {/if}
    {/each}
  </div>
</div>

<style>
  .editor { display: grid; gap: 12px; }
  .item { display: grid; gap: 8px; padding: 12px; border: 1px solid #444; border-radius: 8px; }
  header { display: flex; justify-content: space-between; align-items: center; }
  label { font-size: 0.85rem; opacity: 0.8; }
 
  button { padding: 6px 10px; cursor: pointer; }
  .actions { display: flex; gap: 8px; }

  textarea, input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  background: #0d192e;
  color: #e2e8f0;
  border: 1px solid #2b4264;
  border-radius: 4px;
  font: inherit;
}

textarea:focus, input:focus {
  outline: none;
  border-color: #4776ad;
}

textarea::placeholder {
  color: #718096;
}
</style>