<script>
  import DeckReview from "./DeckReview.svelte";

  let {
    version = null, previewDeck = null,
    loading = false, busy = false, error = "", previewError = "",
    onMarkViewed, onDelete, onAssignRetiming, onPublication
  } = $props();

  let remarks = $state("");

  $effect(() => {
    remarks = version?.remarks ?? "";
  });

  function formatDate(value) {
    return value ? new Date(value).toLocaleString() : "—";
  }

  let canDelete = $derived(version && !version.isPrimary &&
    !version.primaryFor && !version.retimingAssignedToId);

  let canRetime = $derived(version && !version.isPrimary &&
    !version.primaryFor && !version.publishedAt &&
    !version.retimingAssignedToId);
</script>

{#if version}
  <div class="review">
    <header>
      <h2>{version.deckTitle ?? version.library?.title}</h2>
      <p class="slug">{version.slug}</p>

      <div class="badges">
        {#if version.isPrimary || version.primaryFor}
          <span class="badge green">Primary Version</span>
        {/if}

        {#if version.viewedAt}
          <span class="badge green">Viewed</span>
        {:else}
          <span class="badge amber">Unreviewed</span>
        {/if}

        {#if version.retimingAssignedToId}
          <span class="badge blue">Retiming Assigned</span>
        {/if}

        {#if version.publishedAt}
          <span class="badge green">Published</span>
        {/if}
      </div>
    </header>

    <div class="metadata">
      <div><small>Version Title</small><strong>{version.title || version.slug}</strong></div>
      <div><small>Recorded By</small><strong>{version.uploaderName ?? "—"}</strong></div>
      <div><small>Audio File</small><strong>{version.fileName ?? "—"}</strong></div>
      <div><small>Uploaded</small><strong>{formatDate(version.createdAt)}</strong></div>
      <div><small>Last Viewed</small><strong>{formatDate(version.viewedAt)}</strong></div>
      <div><small>Retiming Teacher</small><strong>{version.retimingTeacherName ?? "—"}</strong></div>
    </div>

    <DeckReview {previewDeck} previewOnly={true} {loading} error={previewError} />

    {#if !loading && !previewDeck && version.fileName}
      <div class="audio-only">
        <small>Audio recording</small>
        <audio controls src={`/content/audio/${encodeURIComponent(version.fileName)}`} preload="metadata">
          <track kind="captions" />
        </audio>
      </div>
    {/if}

    <div class="remarks">
      <label for="review-remarks">Review Remarks</label>
      <textarea id="review-remarks" bind:value={remarks}
        placeholder="Optional remarks..." rows="4" disabled={busy}></textarea>
      <button class="primary" disabled={busy || loading}
        onclick={() => onMarkViewed(version, remarks)}>
        {version.viewedAt ? "Update Remarks" : "Mark as Viewed"}
      </button>
    </div>

    <div class="actions">
      {#if canRetime && onAssignRetiming}
        <button disabled={busy || loading}
          onclick={() => onAssignRetiming(version)}>Assign Retiming</button>
      {/if}

      {#if onPublication && previewDeck && !version.isPrimary &&
        !version.primaryFor && !version.retimingAssignedToId}
        <button class="primary" disabled={busy || loading}
          onclick={() => onPublication(version)}>Review for Publication</button>
      {/if}

      {#if canDelete && onDelete}
        <button class="danger" disabled={busy || loading}
          onclick={() => onDelete(version)}>Delete Version</button>
      {/if}
    </div>

    {#if error}
      <div class="error" role="alert">{error}</div>
    {/if}
  </div>
{:else}
  <div class="empty">{loading ? "Loading version..." : "Version unavailable."}</div>
{/if}

<style>
  .review { display:flex; flex-direction:column; gap:18px; }
  h2 { margin:0 0 5px; color:var(--text); font-size:23px; }
  .slug { font-family:monospace; font-size:12px; color:var(--muted); margin:0 0 12px; }
  .badges,.actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .badge { padding:5px 9px; border-radius:5px; font-size:11px; }
  .green { background:#244438; color:#a9dec4; }
  .blue { background:#293b50; color:#b0c9e7; }
  .amber { background:#493c23; color:#e6c47e; }
  .metadata { display:grid; grid-template-columns:1fr 1fr; gap:16px; padding:15px; border:1px solid var(--border); background:var(--surface); border-radius:7px; }
  .metadata div { min-width:0; overflow-wrap:anywhere; }
  small { display:block; font-size:11px; color:var(--muted); margin-bottom:6px; }
  strong { font-size:13px; color:var(--text); }
  .remarks { display:flex; flex-direction:column; align-items:flex-start; gap:10px; }
  label { margin:0; color:var(--text); font-size:13px; }
  textarea { width:100%; margin:0; resize:vertical; background:var(--surface); color:var(--text); border:1px solid var(--border); border-radius:6px; padding:12px; font-size:13px; }
  button { width:auto; margin:0; min-height:38px; padding:8px 13px; border:1px solid var(--border); background:var(--surface); color:var(--text); border-radius:6px; font-size:13px; cursor:pointer; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .primary { background:var(--accent); border-color:var(--accent); }
  .danger { color:#e5a6ad; border-color:#87535b; }
  .actions { padding-top:15px; border-top:1px solid var(--border); }
  .audio-only { padding:12px; border:1px solid var(--border); border-radius:7px; }
  audio { width:100%; }
  .empty { padding:30px; text-align:center; color:var(--muted); }
  .error { padding:12px; background:#392629; border:1px solid #78434a; color:#f2a3aa; border-radius:6px; font-size:13px; }
</style>