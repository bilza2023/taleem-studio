

<script>
  import { createEventDispatcher } from 'svelte';
 import { ContentTypes } from 'taleem-core';


  const dispatch = createEventDispatcher();

  export let slide = {};

  $: data = Array.isArray(slide?.data) ? slide.data : [];
  $: quoteIndex = data.findIndex(item => item?.name === ContentTypes.QUOTE);
  $: authorIndex = data.findIndex(item => item?.name === ContentTypes.AUTHOR);
  $: quoteItem = data[quoteIndex];
  $: authorItem = data[authorIndex];

  function updateContent(index, value) {
    if (!slide || !Array.isArray(slide.data) || index < 0) return;

    const updatedSlide = {
      ...slide,
      data: slide.data.map((item, i) =>
        i === index ? { ...item, content: value } : item
      )
    };

    dispatch('update', updatedSlide);
  }
</script>

<div class="quote-editor">
  <header class="editor-header">
    <div class="eyebrow">SLIDE CONTENT</div>
    <h2>Quote</h2>
    <p>Create a memorable quotation with an optional author attribution.</p>
  </header>

  {#if quoteItem}
    <section class="field-card quote-card">
      <div class="field-heading">
        <div>
          <span class="field-number">01</span>
          <label for="quote-content">Quotation</label>
        </div>
        <span class="field-hint">Main message</span>
      </div>

      <textarea
        id="quote-content"
        value={quoteItem.content ?? ''}
        placeholder="Enter your quotation..."
        on:input={event => updateContent(quoteIndex, event.currentTarget.value)}
      ></textarea>
    </section>
  {/if}

  {#if authorItem}
    <section class="field-card author-card">
      <div class="field-heading">
        <div>
          <span class="field-number">02</span>
          <label for="author-content">Author</label>
        </div>
        <span class="field-hint">Attribution</span>
      </div>

      <input
        id="author-content"
        type="text"
        value={authorItem.content ?? ''}
        placeholder="Enter author name..."
        on:input={event => updateContent(authorIndex, event.currentTarget.value)}
      />
    </section>
  {/if}

  {#if !quoteItem && !authorItem}
    <div class="empty-state">No editable quote fields found in this slide.</div>
  {/if}


</div>

<style>
  .quote-editor {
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

  .quote-card { min-height:300px; }
  .author-card { min-height:150px; }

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
    min-height:210px;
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
