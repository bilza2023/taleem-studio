<script>
  import { WorkKind } from "../js/productionViews.js";

  let {
    views = {}, courses = [], teachers = [],
    onAssign, onUnassign, onReview
  } = $props();

  let mode = $state("AvailableRetimings");
  let search = $state("");
  let course = $state("");
  let teacher = $state("");

  const tabs = [
    { key: "AvailableRetimings", label: "Available" },
    { key: "AssignedRetimings", label: "Assigned" }
  ];

  let rows = $derived((views[mode] ?? []).filter(v =>
    (!course || v.courseSlug === course) &&
    (!teacher || String(v.retimingAssignedToId) === teacher) &&
    `${v.deckTitle} ${v.slug} ${v.groupTitle}`.toLowerCase().includes(search.toLowerCase())
  ));
</script>

<div class="worklist">
  <header>
    <div>
      <h2>Retiming</h2>
      <p>Assign existing audio versions for timing corrections.</p>
    </div>
    <button class="primary" onclick={() => onAssign(WorkKind.RETIMING, [])}>+ Assign Retiming</button>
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
    <input bind:value={search} placeholder="Search deck or version..." />
    <select bind:value={course}>
      <option value="">All courses</option>
      {#each courses as c}
        <option value={c.slug}>{c.title}</option>
      {/each}
    </select>
    {#if mode === "AssignedRetimings"}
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
          <th>Deck / Version</th>
          <th>Course / Group</th>
          <th>Recorded By</th>
          <th>Assigned To</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as v (v.slug)}
          <tr>
            <td><strong>{v.deckTitle}</strong><small>{v.slug}</small></td>
            <td>{v.courseTitle}<small>{v.groupTitle}</small></td>
            <td>{v.uploaderName}</td>
            <td>
              {#if v.retimingAssignedToId}
                <span class="badge blue">{v.retimingTeacherName}</span>
              {:else}
                <span class="badge">Unassigned</span>
              {/if}
            </td>
            <td>
              <div class="actions">
                <button onclick={() => onReview(v)}>Review Version</button>
                {#if v.retimingAssignedToId}
                  <button onclick={() => onUnassign(v)}>Unassign</button>
                {:else}
                  <button class="primary" onclick={() => onAssign(WorkKind.RETIMING, [v.slug])}>Assign Retiming</button>
                {/if}
              </div>
            </td>
          </tr>
        {:else}
          <tr><td colspan="5" class="empty">No versions in this worklist.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="count">{rows.length} versions shown</p>
</div>

<style>
  header { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-bottom:22px; }
  h2 { margin:0 0 5px; font-size:24px; color:var(--text); }
  p,small { color:var(--muted); margin:0; }
  small { display:block; margin-top:5px; font-size:12px; }
  .tabs,.filters,.actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  .tabs,.filters { margin-bottom:18px; }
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
  .badge { background:#393337; padding:5px 9px; border-radius:5px; font-size:11px; white-space:nowrap; }
  .blue { background:#293b50; color:#b0c9e7; }
  .empty { padding:38px; color:var(--muted); text-align:center; }
  .count { font-size:12px; margin-top:12px; }
</style>