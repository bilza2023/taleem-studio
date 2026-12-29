<script>
  import { WorkKind } from "../js/productionViews.js";

  let {
    views = {}, courses = [], teachers = [],
    onAssign, onReview, onUnassign, onReassign, onFreeze, onUnfreeze
  } = $props();

  let mode = $state("AvailableDecks");
  let search = $state("");
  let course = $state("");
  let teacher = $state("");

  const tabs = [
    { key: "AvailableDecks", label: "Available" },
    { key: "AssignedDecks", label: "Assigned" },
    { key: "SubmittedDecks", label: "Submitted" },
    { key: "FrozenDecks", label: "Frozen" }
  ];

  let rows = $derived((views[mode] ?? []).filter(d =>
    (!course || d.courseSlug === course) &&
    (!teacher || String(d.deckAssignedToId) === teacher) &&
    `${d.title} ${d.slug} ${d.groupTitle}`.toLowerCase().includes(search.toLowerCase())
  ));
</script>

<div class="worklist">
  <header>
    <div>
      <h2>Deck Development</h2>
      <p>Assign, review and freeze decks.</p>
    </div>
    <button class="primary" onclick={() => onAssign(WorkKind.DECK, [])}>+ Assign Decks</button>
  </header>

  <div class="tabs">
    {#each tabs as tab}
      <button class:active={mode === tab.key}
        onclick={() => { mode = tab.key; teacher = ""; }}>
        {tab.label} <span>{views.counts?.[tab.key] ?? 0}</span>
      </button>
    {/each}
  </div>

  <div class="filters">
    <input bind:value={search} placeholder="Search deck title or slug..." />
    <select bind:value={course}>
      <option value="">All courses</option>
      {#each courses as c}
        <option value={c.slug}>{c.title}</option>
      {/each}
    </select>
    {#if mode === "AssignedDecks" || mode === "SubmittedDecks"}
      <select bind:value={teacher}>
        <option value="">All teachers</option>
        {#each teachers as t}
          <option value={String(t.id)}>{t.email}</option>
        {/each}
      </select>
    {/if}
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Deck</th>
          <th>Course / Group</th>
          <th>Teacher</th>
          <th>Stage</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as d (d.slug)}
          <tr>
            <td>
              <strong>{d.title}</strong>
              <small>{d.slug}</small>
            </td>
            <td>{d.courseTitle}<small>{d.groupTitle}</small></td>
            <td>{d.deckTeacherName}</td>
            <td>
              {#if d.frozenAt}
                <span class="badge green">Frozen</span>
              {:else if d.submittedAt}
                <span class="badge amber">Submitted</span>
              {:else if d.deckAssignedToId}
                <span class="badge blue">Assigned</span>
              {:else}
                <span class="badge">Available</span>
              {/if}
            </td>
            <td>
              <div class="actions">
                {#if d.frozenAt}
                  <button onclick={() => onUnfreeze(d)}>Unfreeze</button>
                {:else if d.submittedAt}
                  <button class="primary" onclick={() => onReview(d)}>Review Deck</button>
                {:else if d.deckAssignedToId}
                  <button onclick={() => onReassign(d)}>Reassign</button>
                  <button onclick={() => onUnassign(d)}>Unassign</button>
                {:else}
                  <button class="primary" onclick={() => onAssign(WorkKind.DECK, [d.slug])}>Assign</button>
                  {#if d.hasDeck}
                    <button onclick={() => onFreeze(d)}>Freeze</button>
                  {/if}
                {/if}
              </div>
            </td>
          </tr>
        {:else}
          <tr><td colspan="5" class="empty">No decks in this worklist.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="count">{rows.length} decks shown</p>
</div>

<style>
  header { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-bottom:22px; }
  h2 { margin:0 0 5px; font-size:24px; color:var(--text); }
  p, small { color:var(--muted); margin:0; }
  small { display:block; font-size:12px; margin-top:5px; }
  .tabs,.filters,.actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .tabs { margin-bottom:18px; }
  .tabs span { margin-left:6px; opacity:.65; }
  .filters { margin-bottom:18px; }
  .filters input { flex:1; min-width:200px; }
  input,select,button { margin:0; width:auto; min-height:38px; background:var(--surface); border:1px solid var(--border); color:var(--text); border-radius:6px; padding:8px 12px; font-size:13px; }
  button { cursor:pointer; white-space:nowrap; }
  button:hover { border-color:var(--muted); }
  button.primary,button.active { background:var(--accent); border-color:var(--accent); }
  .table-wrap { overflow-x:auto; border:1px solid var(--border); border-radius:8px; }
  table { width:100%; margin:0; border-collapse:collapse; font-size:14px; }
  th,td { padding:15px; text-align:left; border-bottom:1px solid var(--border); background:transparent; color:var(--text); }
  th { background:var(--surface); color:var(--muted); font-size:12px; }
  tr:last-child td { border-bottom:0; }
  .badge { padding:5px 9px; background:#393337; border-radius:5px; font-size:11px; white-space:nowrap; }
  .green { background:#244438; color:#a9dec4; }
  .amber { background:#493c23; color:#e6c47e; }
  .blue { background:#293b50; color:#b0c9e7; }
  .empty { padding:38px; text-align:center; color:var(--muted); }
  .count { font-size:12px; margin-top:12px; }
</style>