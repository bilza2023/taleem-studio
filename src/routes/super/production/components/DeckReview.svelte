<script>
  import { TaleemUI } from "$lib/taleem-player";

  let {
    deck = null, previewDeck = null, previewOnly = false,
    loading = false, busy = false, error = "",
    onAccept, onSendBack
  } = $props();

  let width = $state(0);
  let currentTime = $state(0);

  function parseBody(value) {
    try {
      return typeof value === "string" ? JSON.parse(value) : value;
    } catch {
      return null;
    }
  }

  let body = $derived(parseBody(previewDeck ?? deck?.body));
  let slides = $derived(body?.deck ?? body?.slides ?? []);
  let duration = $derived(Number(slides.at(-1)?.end) || 0);
  let height = $derived(Math.round(width * 9 / 16));
  let audioUrl = $derived(body?.audio ? `/content/audio/${encodeURIComponent(body.audio)}` : "");

  let slideIndex = $derived(slides.findIndex(s =>
    currentTime >= s.start && currentTime < s.end
  ));

  let displayTime = $derived(Math.min(currentTime, Math.max(0, duration - 0.001)));

  function goToSlide(index) {
    const slide = slides[index];
    if (slide) currentTime = Math.max(slide.start, slide.end - 0.001);
  }

  $effect(() => {
    if (body) currentTime = 0;
  });
</script>

<div class="review">
  {#if !previewOnly && deck}
    <header>
      <h2>{deck.title}</h2>
      <p class="slug">{deck.slug}</p>
      <span class="badge">Submitted for review</span>
    </header>

    <div class="metadata">
      <div><small>Course</small><strong>{deck.courseTitle ?? deck.courseSlug}</strong></div>
      <div><small>Group</small><strong>{deck.groupTitle ?? deck.groupSlug}</strong></div>
      <div><small>Teacher</small><strong>{deck.deckTeacherName ?? "—"}</strong></div>
      <div><small>Slides</small><strong>{slides.length}</strong></div>
    </div>
  {/if}

  {#if loading}
    <div class="empty">Loading deck...</div>
  {:else if body && slides.length}
    <div class="player">
      <div class="viewport" bind:clientWidth={width}>
        {#if width > 0}
          <TaleemUI deck={body}
            theme={body.theme || "default"}
            currentTime={displayTime}
            {width} {height} />
        {/if}
      </div>

      {#if audioUrl}
        <audio controls src={audioUrl} bind:currentTime preload="metadata">
          <track kind="captions" />
        </audio>
      {:else}
        <div class="controls">
          <button onclick={() => goToSlide(Math.max(0, slideIndex - 1))}
            disabled={slideIndex <= 0}>←</button>

          <select value={String(Math.max(0, slideIndex))}
            onchange={e => goToSlide(Number(e.currentTarget.value))}>
            {#each slides as slide, i}
              <option value={String(i)}>Slide {i + 1} of {slides.length}</option>
            {/each}
          </select>

          <button onclick={() => goToSlide(slideIndex + 1)}
            disabled={slideIndex >= slides.length - 1}>→</button>
        </div>

        {#if duration > 0}
          <input type="range" min="0" max={duration} step="0.01"
            bind:value={currentTime} aria-label="Preview time" />
          <div class="time">{currentTime.toFixed(1)} / {duration.toFixed(1)}s</div>
        {/if}
      {/if}
    </div>
  {:else}
    <div class="empty">Deck preview is unavailable.</div>
  {/if}

  {#if error}
    <div class="error" role="alert">{error}</div>
  {/if}

  {#if !previewOnly && deck}
    <div class="decision">
      <h3>Deck Decision</h3>
      <p>Accepting this deck closes its assignment and freezes the deck for audio production.</p>

      <div class="actions">
        <button class="secondary" disabled={busy || loading}
          onclick={() => onSendBack(deck)}>Send Back</button>
        <button class="primary" disabled={busy || loading || !body || !slides.length}
          onclick={() => onAccept(deck)}>
          {busy ? "Processing..." : "Accept & Freeze"}
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .review { display:flex; flex-direction:column; gap:18px; }
  header h2 { font-size:23px; color:var(--text); margin:0 0 5px; }
  p { color:var(--muted); margin:0; font-size:13px; }
  .slug { margin-bottom:12px; font-family:monospace; }
  .badge { font-size:11px; padding:5px 9px; border-radius:5px; background:#493c23; color:#e6c47e; }
  .metadata { display:grid; grid-template-columns:1fr 1fr; gap:15px; border:1px solid var(--border); padding:15px; border-radius:7px; background:var(--surface); }
  small { display:block; color:var(--muted); font-size:11px; margin-bottom:5px; }
  strong { font-size:13px; color:var(--text); }
  .player { border:1px solid var(--border); border-radius:7px; background:#151515; overflow:hidden; }
  .viewport { width:100%; overflow:hidden; }
  .controls,.actions { display:flex; align-items:center; gap:9px; }
  .controls { padding:12px; }
  .controls select { flex:1; min-width:0; }
  audio { width:calc(100% - 20px); margin:10px; }
  button,select { width:auto; min-height:38px; margin:0; padding:8px 13px; border:1px solid var(--border); border-radius:6px; background:var(--surface); color:var(--text); font-size:13px; }
  button { cursor:pointer; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  input[type="range"] { width:calc(100% - 24px); margin:8px 12px; accent-color:var(--accent); }
  .time { text-align:center; font-size:12px; color:var(--muted); padding-bottom:12px; }
  .decision { border-top:1px solid var(--border); padding-top:18px; }
  .decision h3 { margin:0 0 10px; font-size:17px; color:var(--text); }
  .actions { justify-content:flex-end; margin-top:20px; }
  .primary { background:#28513d; border-color:#3f7056; color:#d9f5e4; }
  .secondary { border-color:#87535b; color:#e8b5bd; }
  .empty { text-align:center; background:var(--surface); color:var(--muted); padding:35px 15px; border:1px solid var(--border); border-radius:7px; font-size:13px; }
  .error { padding:12px; background:#392629; border:1px solid #78434a; color:#f2a3aa; border-radius:6px; font-size:13px; }
</style>