
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';
  
  const dispatch = createEventDispatcher();

  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: headingIndex = data.findIndex(item => item?.name === ContentTypes.HEADING);
  $: heading = data[headingIndex];
  $: bullets = data
    .map((item, index) => ({ item, index }))
    .filter(entry => entry.item?.name === ContentTypes.BULLET);

  function emitUpdate(updatedData) {
    if (!slide) return;
    dispatch('update', { ...slide, data: updatedData });
  }

  function updateContent(index, value) {
    if (index < 0 || index >= data.length) return;

    const updatedData = data.map((item, i) =>
      i === index ? { ...item, content: value } : item
    );

    emitUpdate(updatedData);
  }

  function addBullet() {
    const updatedData = [
      ...data,
      {
        name: ContentTypes.BULLET,
        content: '',
        showAt: 0
      }
    ];

    emitUpdate(updatedData);
  }

  function deleteBullet(index) {
    if (bullets.length <= 1) return;

    emitUpdate(data.filter((item, i) =>
      i !== index
    ));
  }
</script>

<div class="bullet-editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Bullet List</h2>
    <p>Introduce a topic and organize its key points into a clear, readable list.</p>
  </header>

  {#if heading}
    <section class="field-card heading-card">
      <div class="field-heading">
        <div>
          <span class="field-number">01</span>
          <label for="bullet-heading">Heading</label>
        </div>
        <span class="field-hint">Main title</span>
      </div>

      <input
        id="bullet-heading"
        type="text"
        value={heading.content ?? ''}
        placeholder="Enter heading..."
        on:input={event => updateContent(headingIndex, event.currentTarget.value)}
      />
    </section>
  {/if}

  <section class="field-card bullets-card">
    <div class="field-heading">
      <div>
        <span class="field-number">02</span>
        <label>Bullet points</label>
      </div>
      <span class="field-hint">{bullets.length} items</span>
    </div>

    {#each bullets as entry, i (entry.index)}
      <div class="bullet-row">
        <div class="bullet-number">{i + 1}</div>

        <textarea
          aria-label={`Bullet point ${i + 1}`}
          value={entry.item.content ?? ''}
          placeholder="Enter bullet point..."
          on:input={event => updateContent(entry.index, event.currentTarget.value)}
        ></textarea>

        <button
          class="delete-button"
          type="button"
          title="Delete bullet"
          aria-label={`Delete bullet ${i + 1}`}
          disabled={bullets.length <= 1}
          on:click={() => deleteBullet(entry.index)}
        >×</button>
      </div>
    {/each}

    <button class="add-button" type="button" on:click={addBullet}>
      <span>+</span> Add another bullet
    </button>
  </section>

  {#if !heading && bullets.length === 0}
    <div class="empty-state">
      No heading or bullet points found in this slide.
    </div>
  {/if}
</div>

<style>
  .bullet-editor {
    width:100%;
    max-width:1100px;
    min-height:70%;
    margin:auto;
    padding:36px;
    display:flex;
    flex-direction:column;
    gap:26px;
    box-sizing:border-box;
    background:#171f2d;
    border:1px solid #3b4c65;
    border-radius:14px;
    box-shadow:0 12px 36px rgba(0,0,0,.22);
  }

  .editor-header {
    padding-bottom:22px;
    border-bottom:1px solid #35445b;
  }

  .eyebrow {
    color:#60a5fa;
    font-size:11px;
    font-weight:800;
    letter-spacing:2px;
    margin-bottom:10px;
  }

  h2 {
    margin:0;
    color:#f1f5f9;
    font-size:26px;
    font-weight:700;
  }

  .editor-header p {
    margin:8px 0 0;
    color:#94a3b8;
    font-size:14px;
  }

  .field-card {
    padding:24px;
    display:flex;
    flex-direction:column;
    gap:18px;
    background:#202c3e;
    border:1px solid #40516b;
    border-radius:11px;
    box-sizing:border-box;
  }

  .heading-card { min-height:150px; }
  .bullets-card { min-height:250px; }

  .field-heading {
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
  }

  .field-heading > div {
    display:flex;
    align-items:center;
    gap:12px;
  }

  .field-heading label {
    color:#e2e8f0;
    font-size:17px;
    font-weight:700;
  }

  .field-number {
    color:#60a5fa;
    font-size:12px;
    font-weight:800;
  }

  .field-hint {
    color:#8192aa;
    font-size:12px;
  }

  .field-card input,
  .field-card textarea {
    display:block;
    width:100%;
    min-height:58px;
    padding:16px 18px;
    box-sizing:border-box;
    background:#111a29;
    color:#f1f5f9;
    border:1px solid #50627d;
    border-radius:8px;
    outline:none;
    font:inherit;
    font-size:17px;
    line-height:1.6;
    transition:border-color .15s, box-shadow .15s;
  }

  .field-card textarea {
    min-height:90px;
    resize:vertical;
  }

  .field-card input:focus,
  .field-card textarea:focus {
    border-color:#60a5fa;
    box-shadow:0 0 0 3px rgba(96,165,250,.13);
  }

  .bullet-row {
    display:flex;
    align-items:flex-start;
    gap:12px;
  }

  .bullet-number {
    flex:0 0 32px;
    width:32px;
    height:32px;
    display:flex;
    align-items:center;
    justify-content:center;
    margin-top:14px;
    border-radius:50%;
    background:#263b56;
    color:#60a5fa;
    font-size:13px;
    font-weight:800;
  }

  .bullet-row textarea {
    flex:1;
    min-width:0;
  }

  .delete-button {
    flex:0 0 36px;
    width:36px;
    height:36px;
    margin-top:13px;
    border:1px solid #59404a;
    border-radius:7px;
    background:#30232c;
    color:#fca5a5;
    font-size:23px;
    line-height:1;
    cursor:pointer;
  }

  .delete-button:hover:not(:disabled) {
    background:#512b35;
  }

  .delete-button:disabled {
    opacity:.3;
    cursor:not-allowed;
  }

  .add-button {
    align-self:flex-start;
    display:flex;
    align-items:center;
    gap:9px;
    padding:10px 16px;
    border:1px dashed #50627d;
    border-radius:7px;
    background:#192537;
    color:#93c5fd;
    font-size:14px;
    font-weight:600;
    cursor:pointer;
  }

  .add-button:hover {
    background:#263b56;
    border-color:#60a5fa;
  }

  .add-button span {
    font-size:20px;
    line-height:1;
  }

  .empty-state {
    padding:30px;
    color:#94a3b8;
    text-align:center;
    background:#202c3e;
    border:1px solid #40516b;
    border-radius:11px;
  }
</style>
