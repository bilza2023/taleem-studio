<script>
  import { createEventDispatcher, onDestroy } from 'svelte';
  import { loadLesson } from '$lib/utils/player-utils/loadLesson.js';
  import PlayerShell from '$lib/components/playerShell/PlayerShell.svelte';

  export let presentation;
  export let version;
  export let canFreeze = false;
  export let canReject = false;
  export let busy = false;
  export let error = '';

  const dispatch = createEventDispatcher();

  let productionOpinion = '';
  let showPreview = false, previewLoading = false, previewError = '';
  let lesson = null, controller = null;

  $: expertPassed = version.expertDecision === 'PASS';

  async function togglePreview() {
    if (showPreview) {
      cleanupPreview();
      return;
    }

    showPreview = true;
    previewLoading = true;
    previewError = '';

    const request = new AbortController();
    controller = request;

    try {
      const body = typeof version.body === 'string'
        ? JSON.parse(version.body) : structuredClone(version.body);

      const loaded = await loadLesson(body, {
        slug: presentation.slug,
        strict: false,
        signal: request.signal
      });

      if (request.signal.aborted) loaded.destroy();
      else lesson = loaded;

    } catch (err) {
      if (!request.signal.aborted) previewError = err.message;
    } finally {
      if (controller === request) previewLoading = false;
    }
  }

  function cleanupPreview() {
    controller?.abort();
    lesson?.destroy();
    controller = null;
    lesson = null;
    showPreview = false;
    previewLoading = false;
    previewError = '';
  }

  onDestroy(cleanupPreview);

  function decide(decision) {
    if (busy) return;

    if (decision === 'freeze') {
      if (!canFreeze || !expertPassed) return;
    } else if (decision === 'reject') {
      if (!canReject || !productionOpinion.trim()) return;
    } else return;

    dispatch('decision', {
      versionId: version.id,
      decision,
      productionOpinion: productionOpinion.trim()
    });
  }
</script>

<div class="work-page">
  <header>
    <button class="outline" disabled={busy} on:click={() => dispatch('back')}>
      ‹ Back to Deck Freeze
    </button>

    <h1>{presentation.title}</h1>
    <p>
      {presentation.group?.title ? presentation.group.title + ' · ' : ''}
      Version {String(version.number).padStart(3, '0')}
    </p>
  </header>

  <section class="panel">
    <div class="panel-header">
      <strong>Expert Assessment</strong>

      <span class="badge" class:failed={!expertPassed}>
        {expertPassed ? 'Expert Passed' : 'Expert Not Passed'}
      </span>
    </div>

    <div class="panel-body">
      <p>{version.expertOpinion || 'No additional academic remarks.'}</p>
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <strong>Presentation</strong>

      <button class="outline" on:click={togglePreview}>
        {showPreview ? 'Close Preview' : '▷ Preview'}
      </button>
    </div>

    {#if showPreview}
      <div class="preview">
        {#if lesson}
          <PlayerShell deck={lesson.deck} timer={lesson.timer} />
        {:else if previewError}
          <p class="error" role="alert">{previewError}</p>
        {:else if previewLoading}
          <p class="muted">Loading preview...</p>
        {/if}
      </div>
    {/if}
  </section>

  <section class="panel">
    <div class="panel-header"><strong>Production Review</strong></div>

    <div class="panel-body">
      <label for="production-opinion">Production remarks</label>

      <textarea
        id="production-opinion"
        bind:value={productionOpinion}
        rows="5"
        disabled={busy || (!canFreeze && !canReject)}
        placeholder="Presentation quality, formatting, images, SVGs or required improvements..."
      ></textarea>

      {#if !expertPassed}
        <p class="muted">Only Expert Passed versions can be frozen.</p>
      {/if}

      {#if canReject}
        <p class="muted">A written reason is required for rejection.</p>
      {/if}

      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}

      <div class="actions">
        {#if canReject}
          <button class="reject"
            disabled={busy || !productionOpinion.trim()}
            on:click={() => decide('reject')}>
            Reject
          </button>
        {/if}

        {#if canFreeze}
          <button class="primary"
            disabled={busy || !expertPassed}
            on:click={() => decide('freeze')}>
            {busy ? 'Processing...' : '❄ Freeze Deck'}
          </button>
        {/if}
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
  .preview { width:100%; max-width:800px; min-height:250px; margin:0 auto; padding:16px; }
  button,textarea { font:inherit; color:inherit; }
  button { cursor:pointer; border:1px solid transparent; border-radius:6px; padding:9px 16px; }
  button:disabled { opacity:.35; cursor:not-allowed; }
  .outline { background:#101b25; border-color:#506174; }
  .primary { background:#0bcae5; color:#05212c; font-weight:700; }
  .reject { background:transparent; border-color:#e18691; color:#f4a5ad; }
  label { display:block; margin-bottom:8px; color:#aab8c7; }
  textarea { display:block; width:100%; padding:12px; background:#101b25; border:1px solid #506174; border-radius:6px; resize:vertical; }
  .muted { font-size:12px; color:#aab8c7; margin-top:8px; }
  .actions { display:flex; justify-content:flex-end; gap:10px; margin-top:16px; }
  .error { color:#f4a5ad; margin-top:10px; }
</style>