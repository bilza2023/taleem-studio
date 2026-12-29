<script>
  let {
    item = null,
    assignmentMode = "audio",
    mode = "idle",
    busy = false,
    onRecord
  } = $props();
</script>

<header class="studio-header">
  <div>
    <a class="back" href="/teacher">← My Workspace</a>

    <h1>Timings Studio</h1>

    {#if item}
      <div class="context">
        <strong>{item.title}</strong>
        <span>· {item.courseTitle ?? item.courseSlug}</span>
        <span>· {item.groupTitle ?? item.groupSlug}</span>
        <span class="frozen">🔒 Frozen deck</span>
      </div>
    {/if}
  </div>

  <div class="actions">
    {#if assignmentMode === "audio" && mode === "idle"}
      <button class="record" disabled={busy || !item} onclick={onRecord}>
        <span class="record-dot"></span>
        Record New Version
      </button>
    {:else}
      <span class="assignment">
        {mode === "retime" || assignmentMode === "retiming"
          ? "Retiming"
          : "Audio Production"}
      </span>
    {/if}
  </div>
</header>

<style>
  .studio-header { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; margin-bottom:24px; }
  .back { display:inline-block; margin-bottom:14px; text-decoration:none; font-size:13px; font-weight:650; color:var(--teacher-accent); }
  h1 { margin:0 0 8px; font-size:32px; line-height:1.15; font-weight:750; color:var(--teacher-text); letter-spacing:-1px; }
  .context { display:flex; align-items:center; gap:8px; flex-wrap:wrap; color:var(--teacher-muted); font-size:13px; }
  .context strong { color:var(--teacher-text); }
  .frozen,.assignment { background:var(--teacher-accent-soft); color:var(--teacher-accent); padding:5px 10px; border-radius:6px; font-size:12px; font-weight:600; }
  .record { display:flex; align-items:center; gap:12px; width:auto; margin:0; padding:15px 23px; background:#4d5bcc; color:white; border:0; border-radius:9px; font-size:15px; font-weight:650; white-space:nowrap; cursor:pointer; }
  .record:hover { background:#3d49b5; }
  .record:disabled { opacity:.45; cursor:not-allowed; }
  .record-dot { width:12px; height:12px; background:white; border-radius:50%; }
  @media(max-width:768px) { .studio-header { flex-direction:column; align-items:flex-start; } }
</style>