
<script>
  import { createEventDispatcher } from 'svelte';
  import { ContentTypes } from 'taleem-core';
  const dispatch = createEventDispatcher();

  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: titleIndex = data.findIndex(item => item?.name === ContentTypes.TITLE);
  $: textIndex = data.findIndex(item => item?.name === ContentTypes.TEXT);
  $: title = data[titleIndex];
  $: body = data[textIndex];

  function updateContent(index, value) {
    if (!slide || index < 0 || index >= data.length) return;

    const updatedSlide = {
      ...slide,
      data: data.map((item, i) =>
        i === index ? { ...item, content: value } : item
      )
    };

    dispatch('update', updatedSlide);
  }
</script>

<div class="editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Title & Text</h2>
    <p>Give your slide a clear title and supporting explanation.</p>
  </header>

  {#if title}
    <section class="field-card title-card">
      <div class="field-heading">
        <div>
          <span class="field-number">01</span>
          <label for="slide-title">Title</label>
        </div>
        <span class="field-hint">Main heading</span>
      </div>

      <input
        id="slide-title"
        type="text"
        value={title.content ?? ''}
        placeholder="Enter slide title..."
        on:input={event => updateContent(titleIndex, event.currentTarget.value)}
      />
    </section>
  {/if}

  {#if body}
    <section class="field-card text-card">
      <div class="field-heading">
        <div>
          <span class="field-number">02</span>
          <label for="slide-text">Supporting text</label>
        </div>
        <span class="field-hint">Main content</span>
      </div>

      <textarea
        id="slide-text"
        value={body.content ?? ''}
        placeholder="Enter slide content..."
        on:input={event => updateContent(textIndex, event.currentTarget.value)}
      ></textarea>
    </section>
  {/if}

  {#if !title && !body}
    <div class="empty-state">
      No title or text fields found in this slide.
    </div>
  {/if}
</div>

<style>
  .editor {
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

  .title-card { min-height:150px; }
  .text-card { min-height:300px; }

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
    padding:16px 18px;
    box-sizing:border-box;
    background:#111a29;
    color:#f1f5f9;
    border:1px solid #50627d;
    border-radius:8px;
    outline:none;
    font:inherit;
    font-size:17px;
    line-height:1.7;
    transition:border-color .15s, box-shadow .15s;
  }

  .field-card input {
    min-height:58px;
  }

  .field-card textarea {
    min-height:220px;
    resize:vertical;
  }

  .field-card input:focus,
  .field-card textarea:focus {
    border-color:#60a5fa;
    box-shadow:0 0 0 3px rgba(96,165,250,.13);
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
