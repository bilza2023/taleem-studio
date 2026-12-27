<script>
  import { createEventDispatcher } from 'svelte';
  import ImportMedia from '../../components/ImportMedia.svelte';
  import { ContentTypes } from 'taleem-core';
  const dispatch = createEventDispatcher();
  export let slide = {};
  export let slideIndex = -1;

  const icons = ['💡','📘','📚','🧠','🔬','🧪','⚙️','🔭','🌍','🌱','☀️','⚡','💧','🔥','❤️','⭐','🎯','📝','✏️','📊','📈','🔢','➕','➖','✖️','➗','🧮','✅','❌','⚠️','❓','❗','🔍','💻','📱','🏠','🚀','🎨','🎵','🔒','🔑','🧲','🧬','🦠','🌡️','⏳','📐','📏','📦','🔄'];

  const itemTypes = [
    { value: ContentTypes.TITLE, label: 'Title' },
    { value: ContentTypes.HEADING, label: 'Heading' },
    { value: ContentTypes.PARA, label: 'Paragraph' },
    { value: ContentTypes.IMAGE, label: 'Image' },
    { value: ContentTypes.ICON, label: 'Icon + Caption' }
  ];

  let activePicker = -1;
  let search = '';
  let customIcon = '';

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: filteredIcons = icons.filter(icon => icon.includes(search));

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

  function addItem(type, afterIndex = -1) {
    const content = type === ContentTypes.ICON ? { icon: '💡', caption: '' } : '';
    const updated = [...data];
    updated.splice(afterIndex + 1, 0, { name: type, content });
    emitUpdate(updated);
    if (activePicker > afterIndex) activePicker++;
  }

  function deleteItem(index) {
    emitUpdate(data.filter((_, i) => i !== index));
    if (activePicker === index) activePicker = -1;
    else if (activePicker > index) activePicker--;
  }

  function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= data.length) return;
    const updated = [...data];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    emitUpdate(updated);
    activePicker = -1;
  }

  function updateItem(index, patch) {
    emitUpdate(data.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  function updateContent(index, content) {
    updateItem(index, { content });
  }

  function updateIconContent(index, patch) {
    const item = data[index];
    if (!item) return;
    updateContent(index, { ...(item.content ?? {}), ...patch });
  }

  function openPicker(index, item) {
    activePicker = activePicker === index ? -1 : index;
    search = '';
    customIcon = item.content?.icon ?? '';
  }

  function selectIcon(index, value) {
    updateIconContent(index, { icon: value });
    activePicker = -1;
  }

  function setCustomIcon(index, value) {
    customIcon = value;
    updateIconContent(index, { icon: value });
  }
</script>

<div class="editor">
  <header>
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Narration</h2>
    <p>Build a sequence of text, images and visual elements.</p>
  </header>

  <div class="sequence-heading">
    <strong>Narration Sequence</strong>
    <span>{data.length} items</span>
  </div>

  {#each data as item, i (i)}
    <section class="item">
      <div class="item-header">
        <div class="item-title">
          <span class="number">{String(i + 1).padStart(2, '0')}</span>
          <strong>{item.name}</strong>
        </div>
        <div class="item-actions">
          <button type="button" class="move" title="Move up" disabled={i === 0} on:click={() => moveItem(i, -1)}>↑</button>
          <button type="button" class="move" title="Move down" disabled={i === data.length - 1} on:click={() => moveItem(i, 1)}>↓</button>
          <button type="button" class="delete" title="Delete item" on:click={() => deleteItem(i)}>✕</button>
        </div>
      </div>

      {#if item.name === ContentTypes.IMAGE}
        <div class="image-editor">
          <ImportMedia src={item.content} on:request={() => requestImage(i)}/>
        </div>

      {:else if item.name === ContentTypes.ICON}
        <div class="icon-editor">
          <button type="button" class="icon-preview" title="Choose icon" on:click={() => openPicker(i, item)}>
            <span>{item.content?.icon || '＋'}</span>
            <small>Change icon</small>
          </button>
          <div class="caption-field">
            <label>Caption</label>
            <textarea rows="2" value={item.content?.caption ?? ''} placeholder="Describe this visual concept..." on:input={e => updateIconContent(i, { caption: e.currentTarget.value })}></textarea>
          </div>
        </div>

        {#if activePicker === i}
          <div class="picker">
            <div class="picker-header">
              <strong>Choose an icon</strong>
              <button type="button" on:click={() => activePicker = -1}>✕</button>
            </div>
            <input class="search" type="search" bind:value={search} placeholder="Search icons..."/>
            <div class="icon-grid">
              {#each filteredIcons as icon}
                <button type="button" class="icon-option" on:click={() => selectIcon(i, icon)}>{icon}</button>
              {/each}
            </div>
            <div class="custom">
              <strong>Custom icon</strong>
              <div class="custom-row">
                <input value={customIcon} placeholder="Paste emoji or Unicode character" on:input={e => setCustomIcon(i, e.currentTarget.value)}/>
                <span>{customIcon}</span>
              </div>
              <button type="button" class="done" on:click={() => activePicker = -1}>Done</button>
            </div>
          </div>
        {/if}

      {:else}
        <label class="text-field">
          {item.name}
          <textarea rows="3" value={typeof item.content === 'string' ? item.content : ''} placeholder="Enter content..." on:input={e => updateContent(i, e.currentTarget.value)}></textarea>
        </label>
      {/if}
    </section>

    <div class="insert-section">
      <span class="add-label">INSERT AFTER ITEM {i + 1}</span>
      <div class="add-item">
        {#each itemTypes as type}
          <button type="button" on:click={() => addItem(type.value, i)}>+ {type.label}</button>
        {/each}
      </div>
    </div>
  {/each}

  {#if data.length === 0}
    <div class="add-section">
      <span class="add-label">ADD FIRST ITEM</span>
      <div class="add-item">
        {#each itemTypes as type}
          <button type="button" on:click={() => addItem(type.value)}>+ {type.label}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .editor{width:100%;max-width:1100px;margin:auto;padding:30px 32px;background:#171f2d;border:1px solid #3b4c65;border-radius:12px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box}
  header{padding-bottom:18px;border-bottom:1px solid #35445b}
  .eyebrow,.add-label{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px}
  .eyebrow{margin-bottom:9px}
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
  .icon-editor{display:flex;align-items:center;gap:14px}
  .icon-preview{width:76px;min-width:76px;height:76px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}
  .icon-preview span{font-size:32px}
  .icon-preview small{font-size:10px}
  .caption-field,.text-field{flex:1;min-width:0;display:grid;gap:7px;color:#cbd5e1;font-size:12px}
  textarea,input{box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:7px;padding:11px;font:inherit}
  textarea{width:100%;resize:vertical;min-height:65px}
  .picker{padding:12px;background:#171f2d;border:1px solid #40516b;border-radius:8px;display:grid;gap:10px}
  .picker-header{display:flex;align-items:center;justify-content:space-between;color:#e2e8f0}
  .search{width:100%}
  .icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px;max-height:200px;overflow-y:auto}
  .icon-option{min-height:44px;font-size:23px;padding:4px}
  .custom{display:grid;gap:8px;padding-top:12px;border-top:1px solid #35445b;color:#cbd5e1;font-size:12px}
  .custom-row{display:flex;align-items:center;gap:10px}
  .custom-row input{flex:1;min-width:0}
  .custom-row span{font-size:28px;min-width:35px;text-align:center}
  .done{justify-self:end}
  .insert-section,.add-section{display:grid;gap:8px;padding:0 4px 5px 4px}
  .insert-section{margin-top:-7px;margin-bottom:3px}
  .add-item{display:flex;flex-wrap:wrap;gap:8px}
  .add-label{font-size:10px;color:#8198b8}
  @media(max-width:650px){.editor{padding:18px}.icon-editor{align-items:flex-start}.item{padding:13px}}
</style>