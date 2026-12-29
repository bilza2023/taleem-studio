<script>
  let {
    views = {}, courses = [], onReview
  } = $props();

  let mode = $state("PublicationCandidates");
  let search = $state("");
  let course = $state("");

  const tabs = [
    { key: "PublicationCandidates", label: "Candidates" },
    { key: "PublishedDecks", label: "Published Decks" }
  ];

  let published = $derived(mode === "PublishedDecks");

  let rows = $derived((views[mode] ?? []).filter(d =>
    (!course || d.courseSlug === course) &&
    `${d.title ?? d.deckTitle} ${d.slug} ${d.groupTitle}`.toLowerCase().includes(search.toLowerCase())
  ));

  let versionMap = $derived(new Map((views.Versions ?? []).map(v => [v.slug, v])));
</script>

<div class="worklist">
  <header>
    <h2>Publication</h2>
    <p>Inspect audio versions and manage published lessons.</p>
  </header>

  <div class="tabs">
    {#each tabs as tab}
      <button class:active={mode === tab.key} onclick={() => mode = tab.key}>
        {tab.label} <span>{views.counts?.[tab.key] ?? 0}</span>
      </button>
    {/each}
  </div>

  <div class="filters">
    <input bind:value={search} placeholder="Search deck or version..." />
    <select bind:value={course}>
      <option value="">All courses</option>
      {#each courses as c}
        <option value={c.slug}>{c.title}</option>
      {/each}
    </select>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Deck</th>
          <th>Course / Group</th>
          <th>{published ? "Primary Audio" : "Audio Version"}</th>
          <th>Stage</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as d (d.slug)}
          <tr>
            <td>
              <strong>{published ? d.title : d.deckTitle}</strong>
              <small>{published ? d.slug : d.librarySlug}</small>
            </td>
            <td>{d.courseTitle}<small>{d.groupTitle}</small></td>
            <td>
              {published ? (d.primaryAudioSlug ?? "—") : d.slug}
              {#if !published}<small>{d.uploaderName}</small>{/if}
            </td>
            <td>
              {#if published}
                <span class="badge green">Published</span>
              {:else if d.viewedAt}
                <span class="badge green">Viewed</span>
              {:else}
                <span class="badge amber">Unreviewed</span>
              {/if}
            </td>
            <td>
              {#if published}
                {#if versionMap.has(d.primaryAudioSlug)}
                  <button onclick={() => onReview(versionMap.get(d.primaryAudioSlug))}>Inspect Primary</button>
                {:else}
                  <span class="muted">—</span>
                {/if}
              {:else}
                <button class="primary" onclick={() => onReview(d)}>Review for Publication</button>
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td colspan="5" class="empty">No items in this worklist.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="count">{rows.length} items shown</p>
</div>

<style>
  header { margin-bottom:22px; }
  h2 { margin:0 0 5px; font-size:24px; color:var(--text); }
  p,small,.muted { color:var(--muted); margin:0; }
  small { display:block; font-size:12px; margin-top:5px; }
  .tabs,.filters { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:18px; }
  .tabs span { margin-left:6px; opacity:.65; }
  .filters input { flex:1; min-width:200px; }
  input,select,button { margin:0; width:auto; min-height:38px; background:var(--surface); border:1px solid var(--border); color:var(--text); border-radius:6px; padding:8px 12px; font-size:13px; }
  button { cursor:pointer; white-space:nowrap; }
  button:hover { border-color:var(--muted); }
  button.active,button.primary { background:var(--accent); border-color:var(--accent); }
  .table-wrap { border:1px solid var(--border); border-radius:8px; overflow-x:auto; }
  table { margin:0; width:100%; border-collapse:collapse; font-size:14px; }
  th,td { padding:15px; border-bottom:1px solid var(--border); background:transparent; color:var(--text); text-align:left; }
  th { background:var(--surface); color:var(--muted); font-size:12px; }
  tr:last-child td { border-bottom:0; }
  .badge { padding:5px 9px; border-radius:5px; font-size:11px; white-space:nowrap; }
  .green { background:#244438; color:#a9dec4; }
  .amber { background:#493c23; color:#e6c47e; }
  .empty { padding:38px; color:var(--muted); text-align:center; }
  .count { font-size:12px; margin-top:12px; }
</style>