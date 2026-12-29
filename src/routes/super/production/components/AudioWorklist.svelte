<script>
  import { WorkKind } from "../js/productionViews.js";

  let {
    views = {}, courses = [], teachers = [],
    onAssign, onUnassign, onReview
  } = $props();

  let mode = $state("AvailableAudios");
  let search = $state("");
  let course = $state("");
  let teacher = $state("");

  const tabs = [
    { key: "AvailableAudios", label: "Available" },
    { key: "AssignedAudios", label: "Assigned" },
    { key: "Versions", label: "All Versions" },
    { key: "UnreviewedVersions", label: "Unreviewed" }
  ];

  let versionMode = $derived(mode === "Versions" || mode === "UnreviewedVersions");

  let rows = $derived((views[mode] ?? []).filter(d =>
    (!course || d.courseSlug === course) &&
    (!teacher || String(versionMode ? d.uploadedById : d.audioAssignedToId) === teacher) &&
    `${d.title ?? d.deckTitle} ${d.slug} ${d.groupTitle}`.toLowerCase().includes(search.toLowerCase())
  ));

  function showVersions(deck) {
    mode = "Versions";
    course = deck.courseSlug;
    teacher = "";
    search = deck.slug;
  }
</script>

<div class="worklist">
  <header>
    <div>
      <h2>Audio Production</h2>
      <p>Manage audio assignments and recorded versions.</p>
    </div>
    <button class="primary" onclick={() => onAssign(WorkKind.AUDIO, [])}>+ Assign Audio</button>
  </header>

  <div class="tabs">
    {#each tabs as tab}
      <button class:active={mode === tab.key}
        onclick={() => { mode = tab.key; teacher = ""; search = ""; }}>
        {tab.label} <span>{views.counts?.[tab.key] ?? 0}</span>
      </button>
    {/each}
  </div>

  <div class="filters">
    <input bind:value={search} placeholder="Search deck or audio version..." />
    <select bind:value={course}>
      <option value="">All courses</option>
      {#each courses as c}
        <option value={c.slug}>{c.title}</option>
      {/each}
    </select>
    {#if mode !== "AvailableAudios"}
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
          <th>{versionMode ? "Review" : "Assignment"}</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {#each rows as d (d.slug)}
          <tr>
            <td>
              <strong>{versionMode ? d.deckTitle : d.title}</strong>
              <small>{d.slug}</small>
            </td>
            <td>{d.courseTitle}<small>{d.groupTitle}</small></td>
            <td>{versionMode ? d.uploaderName : d.audioTeacherName}</td>
            <td>
              {#if versionMode}
                {#if d.isPrimary}
                  <span class="badge green">Primary</span>
                {:else if d.viewedAt}
                  <span class="badge green">Viewed</span>
                {:else}
                  <span class="badge amber">Unreviewed</span>
                {/if}
              {:else if d.audioAssignedToId}
                <span class="badge blue">Assigned</span>
              {:else}
                <span class="badge">Available</span>
              {/if}
            </td>
            <td>
              <div class="actions">
                {#if versionMode}
                  <button class="primary" onclick={() => onReview(d)}>Review Version</button>
                {:else}
                  {#if d.audioAssignedToId}
                    <button onclick={() => onUnassign(d)}>Unassign</button>
                  {:else}
                    <button class="primary" onclick={() => onAssign(WorkKind.AUDIO, [d.slug])}>Assign Audio</button>
                  {/if}
                  <button onclick={() => showVersions(d)}>Versions</button>
                {/if}
              </div>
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
  .green { background:#244438; color:#a9dec4; }
  .amber { background:#493c23; color:#e6c47e; }
  .blue { background:#293b50; color:#b0c9e7; }
  .empty { padding:38px; color:var(--muted); text-align:center; }
  .count { margin-top:12px; font-size:12px; }
</style>