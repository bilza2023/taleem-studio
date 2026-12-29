<script>
  let {
    items = [], busy = false,
    onEdit, onSubmit
  } = $props();

  let search = $state("");
  let filter = $state("all");

  let rows = $derived(items.filter(d =>
    (filter === "all" ||
      (filter === "active" && !d.submittedAt) ||
      (filter === "submitted" && d.submittedAt)) &&
    `${d.title} ${d.slug} ${d.courseSlug} ${d.groupSlug}`
      .toLowerCase().includes(search.toLowerCase())
  ));

  let pending = $derived(items.filter(d => !d.submittedAt).length);
  let submitted = $derived(items.length - pending);

  function formatDate(value) {
    return new Date(value).toLocaleDateString(undefined, {
      day:"numeric", month:"short", year:"numeric"
    });
  }
</script>

<section class="worklist">
  <header>
    <div>
      <h2>Assigned Decks</h2>
      <p>Develop assigned lessons and submit them for review.</p>
    </div>

    <span class="total">{items.length} assignments</span>
  </header>

  <div class="toolbar">
    <div class="filters">
      <button class:active={filter === "all"} onclick={() => filter = "all"}>All</button>

      <button class:active={filter === "active"} onclick={() => filter = "active"}>
        To work on <span>{pending}</span>
      </button>

      <button class:active={filter === "submitted"} onclick={() => filter = "submitted"}>
        Awaiting review <span>{submitted}</span>
      </button>
    </div>

    <input bind:value={search} placeholder="Search assigned decks..." />
  </div>

  <div class="items">
    {#each rows as deck (deck.slug)}
      <article class="item">
        <div class="item-main">
          <div class="icon">▤</div>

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
          {#if deck.submittedAt}
            <span class="badge amber">Awaiting review</span>
            <small>Submitted {formatDate(deck.submittedAt)}</small>
          {:else}
            <span class="badge blue">Assigned</span>
          {/if}
        </div>

        <div class="actions">
          {#if !deck.submittedAt}
            <button class="secondary" onclick={() => onEdit(deck)}
              disabled={busy}>Open Editor ↗</button>

            <button class="primary" onclick={() => onSubmit(deck)}
              disabled={busy || !deck.body}>Submit for Review</button>
          {:else}
            <span class="waiting">Submitted to Super ✓</span>
          {/if}
        </div>
      </article>

    {:else}

      <div class="empty">
        <span class="empty-icon">▤</span>
        <h3>No matching decks</h3>
        <p>{items.length ? "Try another search or filter." : "New deck assignments will appear here."}</p>
      </div>

    {/each}
  </div>
</section>

<style>
  .worklist { padding:25px; background:var(--teacher-surface); border:1px solid var(--teacher-border); border-radius:13px; box-shadow:var(--teacher-shadow); }
  header { display:flex; justify-content:space-between; align-items:center; gap:15px; margin-bottom:25px; }
  h2 { font-size:21px; color:var(--teacher-text); margin:0 0 5px; font-weight:700; }
  p { color:var(--teacher-muted); font-size:13px; margin:0; }
  .total { color:var(--teacher-muted); font-size:12px; white-space:nowrap; }
  .toolbar { display:flex; justify-content:space-between; align-items:center; gap:15px; flex-wrap:wrap; margin-bottom:18px; }
  .filters,.actions { display:flex; align-items:center; gap:7px; flex-wrap:wrap; }

  button,input { width:auto; min-height:37px; margin:0; padding:8px 12px; border:1px solid var(--teacher-border); border-radius:7px; color:var(--teacher-text); background:var(--teacher-bg); font-size:12px; }
  button { cursor:pointer; font-weight:600; white-space:nowrap; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .filters button { background:transparent; color:var(--teacher-muted); border-color:transparent; }
  .filters button.active { background:var(--teacher-accent-soft); color:var(--teacher-accent); }
  .filters span { margin-left:4px; opacity:.7; }
  input { min-width:230px; }
  .items { border:1px solid var(--teacher-border); border-radius:9px; overflow:hidden; }
  .item { display:grid; grid-template-columns:minmax(0,1fr) 150px auto; align-items:center; gap:20px; padding:20px; border-bottom:1px solid var(--teacher-border); }
  .item:last-child { border:0; }
  .item-main { display:flex; gap:14px; align-items:center; min-width:0; }
  .icon { display:grid; place-items:center; flex-shrink:0; width:46px; height:46px; border-radius:10px; background:var(--teacher-accent-soft); color:var(--teacher-accent); font-size:24px; }
  .details { min-width:0; overflow-wrap:anywhere; }
  h3 { color:var(--teacher-text); font-size:14px; font-weight:650; margin:0 0 5px; }
  .context { color:var(--teacher-muted); font-size:12px; }
  small { display:block; margin-top:5px; font-size:11px; color:var(--teacher-muted); overflow-wrap:anywhere; }
  .badge { display:inline-block; border-radius:5px; padding:5px 8px; font-weight:600; font-size:11px; }
  .blue { background:var(--teacher-accent-soft); color:var(--teacher-accent); }
  .amber { background:var(--teacher-amber-soft); color:var(--teacher-amber); }
  .primary { background:#4d5bcc; border-color:#4d5bcc; color:white; }
  .secondary { background:var(--teacher-surface); color:var(--teacher-text); }
  .waiting { color:var(--teacher-green); font-size:12px; font-weight:600; }
  .actions { justify-content:flex-end; }
  .empty { text-align:center; padding:55px 20px; }
  .empty-icon { display:inline-block; color:var(--teacher-muted); font-size:30px; margin-bottom:10px; }
  @media(max-width:1000px) { .item { grid-template-columns:1fr; gap:12px; } .actions { justify-content:flex-start; } }
  @media(max-width:600px) { .worklist { padding:15px; } .item { padding:15px; } input { width:100%; min-width:0; } }
</style>