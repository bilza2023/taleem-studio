
<script>
///home/bilal-tariq/00--TALEEM/taleem/src/lib/Editor/slides/templates/TitleAndTextEditor.svelte
import { ContentType } from "$lib/taleem-player/enums";
  import EditableField from "../components/EditableField.svelte";
  
  export let slide;
  export let onChange = () => {};
  export let runningTime = 0;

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

      <EditableField
        label={name === C.TITLE ? "Title" : "Text"}
        object={item}
        property="content"
        multiline={name === C.TEXT}
        {runningTime}
      />

      <div class="timing">Show at {Number(item.showAt ?? 0).toFixed(1)}s</div>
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
  button { padding: 6px 10px; cursor: pointer; }
  .actions { display: flex; gap: 8px; }
  .timing { font-size: 0.85rem; opacity: 0.65; }
</style>
