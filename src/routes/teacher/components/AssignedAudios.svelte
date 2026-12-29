<script>
  let {
    items = [], busy = false,
    onRecord, onVersions
  } = $props();

  let search = $state("");

  let rows = $derived(items.filter(d =>
    `${d.title} ${d.slug} ${d.courseSlug} ${d.groupSlug}`
      .toLowerCase().includes(search.toLowerCase())
  ));
</script>

<section class="worklist">
  <header>
    <div>
      <h2>Assigned Audios</h2>
      <p>Record narration for frozen decks.</p>
    </div>
    <span class="total">{items.length} assignments</span>
  </header>

  <div class="toolbar">
    <input bind:value={search} placeholder="Search audio assignments..." />
  </div>

  <div class="items">
    {#each rows as deck (deck.slug)}
      <article class="item">
        <div class="item-main">
          <div class="icon">♫</div>

          <div class="details">
            <h3>{deck.title}</h3>
            <div class="context">
              {deck.courseTitle ?? deck.courseSlug}
              <span> / </span>
              {deck.groupTitle ?? deck.groupSlug}
            </div>
            <small>{deck.slug}</small>
          </div>
        </div>

        <div class="status">
          <span class="badge">Deck Frozen ✓</span>
          <small>{deck.Versions?.length ?? 0} accessible versions</small>
        </div>

        <div class="actions">
          <button class="secondary" onclick={() => onVersions(deck)}
            disabled={busy}>Versions ({deck.Versions?.length ?? 0})</button>

          <button class="primary" onclick={() => onRecord(deck)}
            disabled={busy}>Record Audio ↗</button>
        </div>
      </article>

    {:else}

      <div class="empty">
        <span class="empty-icon">♫</span>
        <h3>No matching audio assignments</h3>
        <p>{items.length ? "Try another search." : "New audio assignments will appear here."}</p>
      </div>

    {/each}
  </div>
</section>

<style>
  .worklist { padding:25px; background:var(--teacher-surface); border:1px solid var(--teacher-border); border-radius:13px; box-shadow:var(--teacher-shadow); }
  header { display:flex; justify-content:space-between; align-items:center; gap:15px; margin-bottom:25px; }
  h2 { margin:0 0 5px; color:var(--teacher-text); font-size:21px; font-weight:700; }
  p { margin:0; color:var(--teacher-muted); font-size:13px; }
  .total { color:var(--teacher-muted); font-size:12px; white-space:nowrap; }
  .toolbar { margin-bottom:18px; }
  input,button { width:auto; min-height:37px; margin:0; padding:8px 12px; border:1px solid var(--teacher-border); border-radius:7px; color:var(--teacher-text); background:var(--teacher-bg); font-size:12px; }
  input { width:100%; max-width:340px; }
  button { font-weight:600; cursor:pointer; white-space:nowrap; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .items { border:1px solid var(--teacher-border); border-radius:9px; overflow:hidden; }
  .item { display:grid; grid-template-columns:minmax(0,1fr) 160px auto; gap:20px; align-items:center; padding:20px; border-bottom:1px solid var(--teacher-border); }
  .item:last-child { border:0; }
  .item-main { display:flex; gap:14px; align-items:center; min-width:0; }
  .icon { display:grid; place-items:center; width:46px; height:46px; flex-shrink:0; border-radius:10px; background:var(--teacher-green-soft); color:var(--teacher-green); font-size:25px; }
  .details { min-width:0; overflow-wrap:anywhere; }
  h3 { margin:0 0 5px; color:var(--teacher-text); font-size:14px; font-weight:650; }
  .context { color:var(--teacher-muted); font-size:12px; }
  small { display:block; margin-top:5px; font-size:11px; color:var(--teacher-muted); overflow-wrap:anywhere; }
  .badge { display:inline-block; padding:5px 8px; font-size:11px; font-weight:600; border-radius:5px; background:var(--teacher-green-soft); color:var(--teacher-green); }
  .actions { display:flex; justify-content:flex-end; gap:8px; align-items:center; flex-wrap:wrap; }
  .primary { background:#4d5bcc; border-color:#4d5bcc; color:white; }
  .secondary { background:var(--teacher-surface); color:var(--teacher-text); }
  .empty { padding:55px 20px; text-align:center; }
  .empty-icon { display:inline-block; font-size:30px; color:var(--teacher-muted); margin-bottom:10px; }
  @media(max-width:1000px) { .item { grid-template-columns:1fr; gap:12px; } .actions { justify-content:flex-start; } }
  @media(max-width:600px) { .worklist,.item { padding:15px; } }
</style>