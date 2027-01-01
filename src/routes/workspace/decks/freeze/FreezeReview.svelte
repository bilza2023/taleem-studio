<script>
  import { createEventDispatcher } from 'svelte';

  export let presentation;
  export let version;
  export let canFreeze = false;
  export let error = '';

  const dispatch = createEventDispatcher();

  let productionOpinion = '';
  let showPreview = false;

  $: expertPassed = version.expertDecision === 'pass';

  function decide(decision) {
    dispatch('decision', {
      presentationId: presentation.id,
      versionId: version.id,
      decision,
      productionOpinion: productionOpinion.trim()
    });
  }
</script>

<div class="work-page">
  <header>
    <button class="outline" on:click={() => dispatch('back')}>‹ Back to Deck Freeze</button>
    <h1>{presentation.title}</h1>
    <p>Version {String(version.number).padStart(3, '0')}</p>
  </header>

  <section class="panel">
    <div class="panel-header">
      <strong>Expert Assessment</strong>
      <span class="badge" class:failed={!expertPassed}>
        {expertPassed ? 'Expert Passed' : 'Expert Failed'}
      </span>
    </div>
    <div class="panel-body">
      <p>{version.expertOpinion || 'No additional academic remarks.'}</p>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <strong>Presentation</strong>
      <button class="outline" on:click={() => showPreview = !showPreview}>
        {showPreview ? 'Close Preview' : '▷ Preview'}
      </button>
    </div>

    {#if showPreview}
      <div class="preview">
        <slot name="player" {version}>
          <span class="muted">Taleem Player integration pending.</span>
        </slot>
      </div>
    {/if}
  </section>

  <section class="panel">
    <div class="panel-header"><strong>Production Review</strong></div>

    <div class="panel-body">
      <label for="production-opinion">Production remarks</label>

      <textarea id="production-opinion" bind:value={productionOpinion} rows="5"
        placeholder="Presentation quality, formatting, images, SVGs or required improvements...">
      </textarea>

      {#if !expertPassed}
        <p class="muted">This version has Expert Fail and cannot be frozen.</p>
      {/if}

      {#if error}<p class="error" role="alert">{error}</p>{/if}

      <div class="actions">
        <button class="reject"
          disabled={!canFreeze || (expertPassed && !productionOpinion.trim())}
          on:click={() => decide('reject')}>Reject</button>

        <button class="primary"
          disabled={!canFreeze || !expertPassed}
          on:click={() => decide('freeze')}>❄ Freeze Deck</button>
      </div>
    </div>
  </section>
</div>

<style>
  * { box-sizing:border-box; }
  .work-page { max-width:900px; margin:0 auto; }
  header { margin-bottom:24px; }
  h1 { font-size:30px; margin:16px 0 4px; }
  p { margin:0; color:#aab8c7; }
  .panel { background:#0d1720; border:1px solid #465565; border-radius:8px; overflow:hidden; margin-bottom:18px; }
  .panel-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:#1b2937; }
  .panel-body { padding:16px; }
  .badge { background:#173e38; color:#a8e5c8; padding:4px 10px; border-radius:5px; font-size:12px; }
  .badge.failed { background:#462830; color:#f4a5ad; }
  .preview { max-width:800px; min-height:250px; margin:0 auto; padding:16px; display:grid; place-items:center; }
  button,textarea { font:inherit; color:inherit; }
  button { cursor:pointer; border:1px solid transparent; border-radius:6px; padding:9px 16px; }
  button:disabled { opacity:.35; cursor:not-allowed; }
  .outline { background:#101b25; border-color:#506174; }
  .primary { background:#0bcae5; color:#05212c; font-weight:700; }
  .reject { background:transparent; border-color:#e18691; color:#f4a5ad; }
  label { display:block; margin-bottom:8px; color:#aab8c7; }
  textarea { display:block; width:100%; padding:12px; background:#101b25; border:1px solid #506174; border-radius:6px; resize:vertical; }
  .muted { font-size:12px; color:#aab8c7; }
  .actions { display:flex; justify-content:flex-end; gap:10px; margin-top:16px; }
  .error { color:#f4a5ad; margin-top:10px; }
</style>