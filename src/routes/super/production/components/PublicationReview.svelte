<script>
  import DeckReview from "./DeckReview.svelte";

  let {
    version = null, previewDeck = null,
    loading = false, busy = false,
    error = "", previewError = "",
    onPublish
  } = $props();

  let isPrimary = $derived(Boolean(version?.isPrimary || version?.primaryFor));

  let canPublish = $derived(Boolean(
    version && previewDeck && !previewError &&
    !isPrimary && !version.retimingAssignedToId &&
    !loading && !busy
  ));

  let currentPrimary = $derived(
    version?.deck?.primaryAudioSlug ??
    version?.library?.primaryAudioSlug ?? null
  );
</script>

{#if version}
  <div class="review">
    <header>
      <h2>{version.deckTitle ?? version.library?.title}</h2>
      <p class="slug">{version.librarySlug}</p>

      {#if isPrimary}
        <span class="badge green">Current Primary Version</span>
      {:else}
        <span class="badge amber">Publication Candidate</span>
      {/if}
    </header>

    <div class="metadata">
      <div>
        <small>Selected Version</small>
        <strong>{version.slug}</strong>
      </div>
      <div>
        <small>Current Primary</small>
        <strong>{currentPrimary ?? "None"}</strong>
      </div>
      <div>
        <small>Recorded By</small>
        <strong>{version.uploaderName ?? "—"}</strong>
      </div>
      <div>
        <small>Audio File</small>
        <strong>{version.fileName ?? "—"}</strong>
      </div>
    </div>

    <DeckReview {previewDeck} previewOnly={true}
      {loading} error={previewError} />

    <div class="checks">
      <h3>Publication Checks</h3>

      <div class="check">
        <span>Deck frozen</span>
        <span class:passed={version.deck?.frozenAt || version.library?.frozenAt}>
          {version.deck?.frozenAt || version.library?.frozenAt ? "✓ Frozen" : "Not confirmed"}
        </span>
      </div>

      <div class="check">
        <span>Audio file specified</span>
        <span class:passed={version.fileName}>
          {version.fileName ? "✓ Available" : "Missing"}
        </span>
      </div>

      <div class="check">
        <span>Prepared deck preview</span>
        <span class:passed={previewDeck && !previewError}>
          {loading ? "Checking..." : previewDeck && !previewError ? "✓ Valid" : "Unavailable"}
        </span>
      </div>

      <div class="check">
        <span>Retiming assignment</span>
        <span class:passed={!version.retimingAssignedToId}>
          {version.retimingAssignedToId ? "Assigned" : "✓ Clear"}
        </span>
      </div>

      <div class="check">
        <span>Super review</span>
        <span class:passed={version.viewedAt}>
          {version.viewedAt ? "✓ Viewed" : "Unreviewed"}
        </span>
      </div>
    </div>

    {#if version.remarks}
      <div class="remarks">
        <small>Review Remarks</small>
        <p>{version.remarks}</p>
      </div>
    {/if}

    {#if error}
      <div class="error" role="alert">{error}</div>
    {/if}

    {#if !isPrimary}
      <div class="decision">
        <h3>Publish Selected Version</h3>
        <p>This version will become the primary audio and its timings will be applied to the published deck.</p>

        {#if currentPrimary}
          <p class="warning">The current primary version will be replaced.</p>
        {/if}

        <button class="publish" disabled={!canPublish}
          onclick={() => onPublish(version)}>
          {busy ? "Publishing..." : "Publish Version"}
        </button>
      </div>
    {:else}
      <div class="notice">This is the current primary audio version.</div>
    {/if}
  </div>
{:else}
  <div class="empty">{loading ? "Loading version..." : "Publication candidate unavailable."}</div>
{/if}

<style>
  .review { display:flex; flex-direction:column; gap:18px; }
  h2 { margin:0 0 5px; font-size:23px; color:var(--text); }
  h3 { margin:0 0 12px; font-size:16px; color:var(--text); }
  p { margin:0; color:var(--muted); font-size:13px; line-height:1.6; }
  .slug { font-family:monospace; margin-bottom:12px; font-size:12px; }
  .badge { padding:5px 9px; border-radius:5px; font-size:11px; }
  .green { background:#244438; color:#a9dec4; }
  .amber { background:#493c23; color:#e6c47e; }
  .metadata { display:grid; grid-template-columns:1fr 1fr; gap:16px; padding:15px; border:1px solid var(--border); background:var(--surface); border-radius:7px; }
  .metadata div { min-width:0; overflow-wrap:anywhere; }
  small { display:block; color:var(--muted); font-size:11px; margin-bottom:6px; }
  strong { font-size:13px; color:var(--text); }
  .checks,.remarks { padding:15px; background:var(--surface); border:1px solid var(--border); border-radius:7px; }
  .check { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:11px 0; border-bottom:1px solid var(--border); font-size:13px; color:var(--muted); }
  .check:last-child { border-bottom:0; padding-bottom:0; }
  .check span:last-child { text-align:right; color:#e6c47e; }
  .check .passed { color:#a9dec4 !important; }
  .decision { padding-top:18px; border-top:1px solid var(--border); }
  .warning { margin-top:10px; color:#e6c47e; }
  .publish { width:100%; padding:13px; margin:18px 0 0; border:1px solid #3f7056; background:#28513d; color:#d9f5e4; border-radius:6px; font-size:14px; cursor:pointer; }
  .publish:disabled { opacity:.45; cursor:not-allowed; }
  .notice { background:#244438; border:1px solid #3f7056; padding:13px; color:#a9dec4; font-size:13px; border-radius:6px; }
  .error { background:#392629; border:1px solid #78434a; padding:12px; color:#f2a3aa; border-radius:6px; font-size:13px; }
  .empty { padding:30px; text-align:center; color:var(--muted); }
</style>