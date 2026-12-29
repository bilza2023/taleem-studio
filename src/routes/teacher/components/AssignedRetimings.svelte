<script>
  let {
    items = [], busy = false,
    onRetime
  } = $props();

  let search = $state("");

  let rows = $derived(items.filter(v =>
    `${v.title} ${v.slug} ${v.librarySlug} ${v.library?.title}
      ${v.library?.courseSlug} ${v.library?.groupSlug}`
      .toLowerCase().includes(search.toLowerCase())
  ));
</script>

<section class="worklist">
  <header>
    <div>
      <h2>Assigned Retimings</h2>
      <p>Synchronize existing audio recordings with their decks.</p>
    </div>
    <span class="total">{items.length} assignments</span>
  </header>

  <div class="toolbar">
    <input bind:value={search} placeholder="Search retiming assignments..." />
  </div>

  <div class="items">
    {#each rows as version (version.slug)}
      <article class="item">
        <div class="item-main">
          <div class="icon">◷</div>

          <div class="details">
            <h3>{version.library?.title ?? version.librarySlug}</h3>

            <div class="context">
              {version.library?.courseSlug ?? ""}
              {#if version.library?.groupSlug}
                / {version.library.groupSlug}
              {/if}
            </div>

            <small>Version: {version.slug}</small>
            <small>{version.fileName ?? "No audio filename"}</small>
          </div>
        </div>

        <div class="status">
          <span class="badge">Retiming Assigned</span>
        </div>

        <div class="actions">
          <button class="primary" onclick={() => onRetime(version)}
            disabled={busy}>Open Timings ↗</button>
        </div>
      </article>

    {:else}

      <div class="empty">
        <span class="empty-icon">◷</span>
        <h3>No matching retiming assignments</h3>
        <p>{items.length ? "Try another search." : "New retiming assignments will appear here."}</p>
      </div>

    {/each}
  </div>
</section>

<style>
  .worklist { padding:25px; background:var(--teacher-surface); border:1px solid var(--teacher-border); border-radius:13px; box-shadow:var(--teacher-shadow); }
  header { display:flex; justify-content:space-between; align-items:center; gap:15px; margin-bottom:25px; }
  h2 { color:var(--teacher-text); margin:0 0 5px; font-size:21px; font-weight:700; }
  p { color:var(--teacher-muted); margin:0; font-size:13px; }
  .total { color:var(--teacher-muted); font-size:12px; white-space:nowrap; }
  .toolbar { margin-bottom:18px; }
  input,button { width:auto; min-height:37px; margin:0; padding:8px 12px; border:1px solid var(--teacher-border); border-radius:7px; background:var(--teacher-bg); color:var(--teacher-text); font-size:12px; }
  input { width:100%; max-width:340px; }
  button { cursor:pointer; font-weight:600; white-space:nowrap; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .items { border:1px solid var(--teacher-border); border-radius:9px; overflow:hidden; }
  .item { display:grid; grid-template-columns:minmax(0,1fr) 170px auto; gap:20px; align-items:center; padding:20px; border-bottom:1px solid var(--teacher-border); }
  .item:last-child { border:0; }
  .item-main { display:flex; gap:14px; align-items:center; min-width:0; }
  .icon { display:grid; place-items:center; width:46px; height:46px; flex-shrink:0; border-radius:10px; background:var(--teacher-amber-soft); color:var(--teacher-amber); font-size:26px; }
  .details { min-width:0; overflow-wrap:anywhere; }
  h3 { color:var(--teacher-text); margin:0 0 5px; font-size:14px; font-weight:650; }
  .context { color:var(--teacher-muted); font-size:12px; }
  small { display:block; margin-top:5px; color:var(--teacher-muted); font-size:11px; overflow-wrap:anywhere; }
  .badge { display:inline-block; padding:5px 8px; border-radius:5px; background:var(--teacher-amber-soft); color:var(--teacher-amber); font-size:11px; font-weight:600; }
  .actions { display:flex; justify-content:flex-end; }
  .primary { background:#4d5bcc; border-color:#4d5bcc; color:white; }
  .empty { padding:55px 20px; text-align:center; }
  .empty-icon { display:inline-block; color:var(--teacher-muted); font-size:30px; margin-bottom:10px; }
  @media(max-width:1000px) { .item { grid-template-columns:1fr; gap:12px; } .actions { justify-content:flex-start; } }
  @media(max-width:600px) { .worklist,.item { padding:15px; } }
</style>