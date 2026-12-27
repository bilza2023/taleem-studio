
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';
  import Icons from '../../assets/Icons.js';

  const dispatch = createEventDispatcher();
  export let slide = {};

  const iconEntries = Object.entries(Icons)
    .map(([name, value]) => ({ name, value: String(value).trim() }))
    .filter(icon => icon.value);

  let activePicker = -1;
  let search = '';
  let customIcon = '';

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: items = data.map((item, index) => ({ item, index }))
    .filter(x => x.item?.name === ContentTypes.ITEM);

  $: filteredIcons = iconEntries.filter(icon =>
    icon.name.toLowerCase().includes(search.toLowerCase()) ||
    icon.value.includes(search)
  );

  function emitUpdate(updatedData) {
    dispatch('update', { ...slide, data: updatedData });
  }

  function addItem() {
    emitUpdate([...data, {
      name: ContentTypes.ITEM,
      content: { icon: '💡', text: '' }
    }]);
  }

  function deleteItem(index) {
    if (items.length <= 1) return;
    emitUpdate(data.filter((_, i) => i !== index));
    activePicker = -1;
  }

  function updateContent(index, patch) {
    emitUpdate(data.map((item, i) =>
      i === index
        ? { ...item, content: { ...(item.content ?? {}), ...patch } }
        : item
    ));
  }

  function openPicker(index) {
    activePicker = activePicker === index ? -1 : index;
    search = '';
    customIcon = data[index]?.content?.icon ?? '';
  }

  function selectIcon(index, value) {
    updateContent(index, { icon: value });
    customIcon = value;
    activePicker = -1;
  }

  function setCustomIcon(index, value) {
    customIcon = value;
    updateContent(index, { icon: value });
  }

  function updateColumns(value) {
    dispatch('update', { ...slide, columns: Math.max(1, Math.min(12, Number(value) || 1)) });
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Icon Grid</h2>
    <p>Present ideas using icons and short descriptions.</p>
  </header>

  <section class="field-card settings">
    <div class="field-heading">
      <span class="field-number">01</span>
      <label>Grid Columns</label>
    </div>
    <input class="columns-input" type="number" min="1" max="12" step="1" value={slide.columns ?? 2} on:input={e => updateColumns(e.currentTarget.value)}/>
  </section>

  <div class="sequence-heading">
    <div>
      <span class="field-number">02</span>
      <strong>Icon Items</strong>
    </div>
    <span class="field-hint">{items.length} items</span>
  </div>

  {#each items as entry, i (entry.index)}
    <section class="field-card">
      <div class="item">
        <button type="button" class="icon-button" title="Choose icon" on:click={() => openPicker(entry.index)}>
          <span>{entry.item.content?.icon || '＋'}</span>
          <small>Change</small>
        </button>

        <div class="fields">
          <div class="field-heading">
            <span class="field-number">{String(i + 1).padStart(2, '0')}</span>
            <label>Item Description</label>
          </div>
          <input class="text-input" value={entry.item.content?.text ?? ''} placeholder="Enter description..." on:input={e => updateContent(entry.index, { text: e.currentTarget.value })}/>
        </div>

        <button type="button" class="delete" disabled={items.length <= 1} on:click={() => deleteItem(entry.index)}>✕</button>
      </div>

      {#if activePicker === entry.index}
        <div class="picker">
          <div class="picker-header">
            <strong>Visual Vocabulary</strong>
            <button type="button" on:click={() => activePicker = -1}>✕</button>
          </div>

          <input class="search" type="search" bind:value={search} placeholder="Search icons by name or character..."/>

          <div class="icon-grid">
            {#each filteredIcons as icon}
              <button type="button" class="icon-option" title={icon.name} on:click={() => selectIcon(entry.index, icon.value)}>
                <span>{icon.value}</span>
                <small>{icon.name}</small>
              </button>
            {/each}
          </div>

          {#if filteredIcons.length === 0}
            <p class="empty">No matching icons found.</p>
          {/if}

          <div class="custom">
            <strong>Custom UTF-8 icon</strong>
            <div class="custom-row">
              <input value={customIcon} placeholder="Paste emoji or Unicode character" on:input={e => setCustomIcon(entry.index, e.currentTarget.value)}/>
              <span class="custom-preview">{customIcon}</span>
            </div>
            <small>Any emoji, symbol or Unicode character is accepted.</small>
            <button type="button" on:click={() => activePicker = -1}>Done</button>
          </div>
        </div>
      {/if}
    </section>
  {/each}

  <button type="button" class="add-button" on:click={addItem}>+ Add Item</button>
</div>

<style>
.editor{width:100%;max-width:1100px;min-height:70%;margin:auto;padding:36px;display:flex;flex-direction:column;gap:20px;box-sizing:border-box;background:#171f2d;border:1px solid #3b4c65;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.22)}
.editor-header{padding-bottom:22px;border-bottom:1px solid #35445b}
.eyebrow{color:#60a5fa;font-size:11px;font-weight:800;letter-spacing:2px;margin-bottom:10px}
h2{margin:0;color:#f1f5f9;font-size:26px}
.editor-header p{margin:8px 0 0;color:#94a3b8;font-size:14px}
.field-card{padding:18px 20px;background:#202c3e;border:1px solid #40516b;border-radius:11px}
.field-heading{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.field-heading label,.sequence-heading strong{color:#e2e8f0;font-size:15px;font-weight:700}
.field-number{color:#60a5fa;font-size:12px;font-weight:800}
.field-hint{color:#8192aa;font-size:12px}
.sequence-heading{display:flex;align-items:center;justify-content:space-between}
.sequence-heading>div{display:flex;align-items:center;gap:12px}
.settings{display:flex;align-items:center;justify-content:space-between}
.settings .field-heading{margin:0}
input{box-sizing:border-box;background:#111a29;color:#f1f5f9;border:1px solid #50627d;border-radius:7px;padding:11px 13px;font:inherit;outline:none}
input:focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(96,165,250,.13)}
.columns-input{width:90px}
.item{display:flex;align-items:center;gap:14px}
.icon-button{width:65px;min-width:65px;height:65px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:#111a29;border:1px solid #50627d;border-radius:7px;color:#e2e8f0;cursor:pointer}
.icon-button span{font-size:29px;line-height:1.1}
.icon-button small{font-size:10px;color:#94a3b8}
.fields{flex:1;min-width:0}
.fields .field-heading{margin-bottom:8px}
.text-input{width:100%}
button{cursor:pointer;padding:8px 12px;background:#263b56;color:#e2e8f0;border:1px solid #50627d;border-radius:6px}
button:hover{background:#345174}
button:disabled{opacity:.3;cursor:not-allowed}
.delete{background:transparent;color:#fca5a5}
.picker{margin-top:16px;padding:14px;background:#111a29;border:1px solid #40516b;border-radius:8px;display:grid;gap:12px}
.picker-header{display:flex;justify-content:space-between;align-items:center;color:#e2e8f0}
.search{width:100%}
.icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px;max-height:300px;overflow-y:auto;padding:3px}
.icon-option{min-width:0;min-height:65px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:5px;background:#202c3e;color:#e2e8f0}
.icon-option span{font-size:27px;line-height:1.2}
.icon-option small{font-size:9px;color:#aebed1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.empty{color:#94a3b8;font-size:13px}
.custom{display:grid;gap:9px;padding-top:12px;border-top:1px solid #40516b;color:#e2e8f0;font-size:12px}
.custom-row{display:flex;align-items:center;gap:10px}
.custom-row input{flex:1;min-width:0}
.custom-preview{font-size:30px;min-width:40px;text-align:center}
.custom small{color:#94a3b8}
.custom button{justify-self:end}
.add-button{align-self:flex-start;padding:10px 16px}
@media(max-width:600px){.editor{padding:18px}.item{gap:8px}.icon-button{width:52px;min-width:52px;height:58px}}
</style>
