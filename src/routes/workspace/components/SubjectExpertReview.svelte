<script>
  import { onMount, createEventDispatcher } from 'svelte';
  import { loadLesson } from '$lib/utils/player-utils/loadLesson.js';
  import PlayerShell from '$lib/components/playerShell/PlayerShell.svelte';

  export let presentation;
  export let version;
  export let chapterTitle = '';
  export let canReview = false;
  export let reviewError = '';

  const dispatch = createEventDispatcher();

  let lesson = null, playerError = '';
  let expertOpinion = '', error = '';

  onMount(() => {
    const controller = new AbortController();
    let loaded = null;

    (async () => {
      try {
        const body = typeof version.body === 'string'
          ? JSON.parse(version.body) : structuredClone(version.body);

        loaded = await loadLesson(body, {
          slug: presentation.slug,
          strict: false,
          signal: controller.signal
        });

        if (controller.signal.aborted) {
          loaded.destroy();
          return;
        }

        lesson = loaded;
      } catch (err) {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        playerError = err.message ?? String(err);
      }
    })();

    return () => {
      controller.abort();
      loaded?.destroy();
    };
  });

  function back() {
    if (expertOpinion.trim() &&
        !window.confirm('Discard the unsaved Expert Opinion?')) return;

    dispatch('back');
  }

  function decide(expertDecision) {
    error = '';

    if (!canReview || !lesson || !['PASS', 'FAIL'].includes(expertDecision)) return;

    if (expertDecision === 'FAIL' && !expertOpinion.trim()) {
      error = 'Please record the reason for Expert Fail.';
      return;
    }

    dispatch('decision', {
      versionId: version.id,
      expertDecision,
      expertOpinion: expertOpinion.trim()
    });
  }
</script>

<div class="work-page">
  <header class="work-header">
    <button class="outline" disabled={!canReview} on:click={back}>
      ‹ Back to Subject Expert
    </button>

    <div>
      <h1>{presentation.title}</h1>
      <p>
        {chapterTitle ? chapterTitle + ' · ' : ''}
        Version {String(version.number).padStart(3, '0')} · Awaiting expert review
      </p>
    </div>
  </header>

  <section class="panel">
    <div class="panel-header">
      <strong>Preview</strong>
      <span class="muted">Read only</span>
    </div>

    <div class="player-container">
      {#if lesson}
        <PlayerShell deck={lesson.deck} timer={lesson.timer} />
      {:else if playerError}
        <div class="player-status error" role="alert">{playerError}</div>
      {:else}
        <div class="player-status">Loading preview...</div>
      {/if}
    </div>
  </section>

  <section class="panel">
    <div class="panel-header">
      <strong>Expert Opinion</strong>
    </div>

    <div class="form-body">
      <label for="expert-opinion">Academic observations or corrections</label>

      <textarea
        id="expert-opinion"
        bind:value={expertOpinion}
        on:input={() => error = ''}
        rows="6"
        placeholder="Record your academic opinion here..."
        disabled={!canReview}
      ></textarea>

      <p class="muted">A written reason is required for Fail.</p>

      {#if error || reviewError}
        <p class="error" role="alert">{error || reviewError}</p>
      {/if}

      <div class="actions">
        <button class="fail"
          disabled={!canReview || !lesson || !expertOpinion.trim()}
          on:click={() => decide('FAIL')}>
          Expert Fail
        </button>

        <button class="primary"
          disabled={!canReview || !lesson}
          on:click={() => decide('PASS')}>
          Expert Pass
        </button>
      </div>
    </div>
  </section>
</div>

<style>
  * { box-sizing:border-box; }
  .work-page { max-width:900px; margin:0 auto; }
  .work-header { display:flex; flex-direction:column; align-items:flex-start; gap:16px; margin-bottom:22px; }
  h1 { font-size:30px; line-height:1.2; margin:0 0 5px; letter-spacing:-.5px; }
  p { margin:0; color:#aab8c7; }
  .panel { border:1px solid #465565; border-radius:8px; overflow:hidden; background:#0d1720; margin-bottom:18px; }
  .panel-header { padding:10px 14px; display:flex; align-items:center; justify-content:space-between; background:#1b2937; }
  .player-container { width:100%; max-width:800px; min-width:0; margin:0 auto; padding:12px; }
  .player-status { min-height:250px; display:grid; place-items:center; text-align:center; color:#aab8c7; padding:20px; }
  .form-body { padding:16px; }
  label { display:block; color:#aab8c7; margin-bottom:8px; }
  textarea { width:100%; min-height:120px; padding:12px; background:#101b25; border:1px solid #506174; border-radius:6px; resize:vertical; display:block; margin-bottom:9px; font:inherit; color:inherit; }
  .actions { display:flex; justify-content:flex-end; gap:10px; margin-top:16px; }
  button { font:inherit; cursor:pointer; border:1px solid transparent; border-radius:6px; white-space:nowrap; }
  button:disabled { opacity:.4; cursor:not-allowed; }
  .outline { border:1px solid #506174; background:#101b25; color:#edf3fb; padding:8px 13px; }
  .primary { background:#0bcae5; color:#05212c; font-weight:700; padding:10px 19px; }
  .fail { border:1px solid #e18691; background:transparent; color:#f4a5ad; font-weight:600; padding:10px 19px; }
  .primary:hover:not(:disabled) { background:#55e7fa; }
  .fail:hover:not(:disabled) { background:#462830; }
  .muted { color:#aab8c7; font-size:12px; }
  .error { color:#f4a5ad; margin-top:10px; }

  @media(max-width:600px) {
    h1 { font-size:24px; }
    .player-container { padding:6px; }
    .form-body { padding:12px; }
    .actions { flex-wrap:wrap; }
  }
</style>