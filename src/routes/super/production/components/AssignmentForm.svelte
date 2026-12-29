<script>
  import { WorkKind } from "../js/productionViews.js";

  let {
    kind = WorkKind.DECK,
    items = [],
    teachers = [],
    courses = [],
    initialIds = [],
    busy = false,
    error = "",
    onSave
  } = $props();

  let teacherId = $state("");
  let course = $state("");
  let group = $state("");
  let search = $state("");
  let selected = $state([]);
  let showExistingVersions = $state(false);
  let localError = $state("");

  $effect(() => {
    selected = [...initialIds];
  });

  let activeTeachers = $derived(teachers.filter(t => t.isActive));

  let retiming = $derived(kind === WorkKind.RETIMING);
  let audio = $derived(kind === WorkKind.AUDIO);

  let label = $derived(retiming ? "Audio Versions" : "Decks");

  let availableCourses = $derived(courses.filter(c =>
    items.some(item => item.courseSlug === c.slug)
  ));

  let courseItems = $derived(items.filter(item =>
    !course || item.courseSlug === course
  ));

  let groups = $derived([...new Map(
    courseItems.map(item => [
      `${item.courseSlug}::${item.groupSlug}`,
      {
        key: `${item.courseSlug}::${item.groupSlug}`,
        title: item.groupTitle,
        courseTitle: item.courseTitle
      }
    ])
  ).values()]);

  let visible = $derived(courseItems.filter(item =>
    (!group || `${item.courseSlug}::${item.groupSlug}` === group) &&
    `${item.title ?? item.deckTitle} ${item.slug} ${item.librarySlug ?? ""}`
      .toLowerCase().includes(search.toLowerCase())
  ));

  function toggle(slug) {
    selected = selected.includes(slug)
      ? selected.filter(id => id !== slug)
      : [...selected, slug];
    localError = "";
  }

  function selectVisible() {
    selected = [...new Set([...selected, ...visible.map(item => item.slug)])];
    localError = "";
  }

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    localError = "";

    if (!teacherId) {
      localError = "Select a teacher.";
      return;
    }

    if (!selected.length) {
      localError = `Select at least one item.`;
      return;
    }

    const ids = selected.filter(id => items.some(item => item.slug === id));

    if (ids.length !== selected.length) {
      localError = "Some selected items are no longer available.";
      return;
    }

    onSave({
      teacherId: Number(teacherId),
      ids,
      showExistingVersions: audio && showExistingVersions
    });
  }
</script>

<form id="assignment-form" onsubmit={submit}>

  <section>
    <label for="assignment-teacher">Assign to Teacher</label>
    <select id="assignment-teacher" bind:value={teacherId} required disabled={busy}>
      <option value="">Select teacher...</option>
      {#each activeTeachers as teacher (teacher.id)}
        <option value={String(teacher.id)}>{teacher.name || teacher.email}</option>
      {/each}
    </select>

    {#if activeTeachers.length === 0}
      <p class="muted">No active teachers available.</p>
    {/if}
  </section>

  {#if audio}
    <section class="option">
      <label class="checkbox-label">
        <input type="checkbox" bind:checked={showExistingVersions} disabled={busy} />
        <div>
          <strong>Show existing audio versions</strong>
          <small>Allow the assigned teacher to access existing versions.</small>
        </div>
      </label>
    </section>
  {/if}

  <section>
    <div class="section-heading">
      <h3>Select {label}</h3>
      <span class="selected-count">{selected.length} selected</span>
    </div>

    <div class="filters">
      <select bind:value={course} onchange={() => group = ""} disabled={busy}>
        <option value="">All courses</option>
        {#each availableCourses as c}
          <option value={c.slug}>{c.title}</option>
        {/each}
      </select>

      <select bind:value={group} disabled={busy}>
        <option value="">All groups</option>
        {#each groups as g (g.key)}
          <option value={g.key}>
            {course ? g.title : `${g.courseTitle} / ${g.title}`}
          </option>
        {/each}
      </select>

      <input bind:value={search} placeholder="Search title or slug..." disabled={busy} />
    </div>

    <div class="selection-actions">
      <button type="button" onclick={selectVisible}
        disabled={busy || !visible.length}>Select visible ({visible.length})</button>
      <button type="button" onclick={() => selected = []}
        disabled={busy || !selected.length}>Clear selection</button>
    </div>

    <div class="items">
      {#each visible as item (item.slug)}
        <label class="item" class:selected={selected.includes(item.slug)}>
          <input type="checkbox" checked={selected.includes(item.slug)}
            onchange={() => toggle(item.slug)} disabled={busy} />
          <div class="item-details">
            <strong>{retiming ? item.deckTitle : item.title}</strong>
            <small>{item.slug}</small>
            <small>{item.courseTitle} / {item.groupTitle}</small>
            {#if retiming}
              <small>Recorded by: {item.uploaderName}</small>
            {/if}
          </div>
        </label>
      {:else}
        <div class="empty">No available items match these filters.</div>
      {/each}
    </div>

    <p class="muted">{visible.length} available items shown.</p>
  </section>

  {#if error || localError}
    <div class="error" role="alert">{localError || error}</div>
  {/if}

</form>

<style>
  form { margin:0; display:flex; flex-direction:column; gap:22px; }
  section { margin:0; }
  label { display:block; margin-bottom:8px; font-size:13px; color:var(--text); }
  input,select,button { margin:0; min-height:40px; padding:9px 12px; background:var(--background); border:1px solid var(--border); border-radius:6px; color:var(--text); font-size:13px; }
  select,input:not([type="checkbox"]) { width:100%; }
  input[type="checkbox"] { width:18px; height:18px; min-height:18px; padding:0; flex-shrink:0; accent-color:var(--accent); }
  button { width:auto; cursor:pointer; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .section-heading { display:flex; align-items:center; justify-content:space-between; margin-bottom:13px; }
  h3 { margin:0; font-size:17px; color:var(--text); }
  .selected-count { background:var(--accent); color:#fff; padding:5px 10px; border-radius:5px; font-size:12px; }
  .filters { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .filters input { grid-column:1 / -1; }
  .selection-actions { display:flex; justify-content:space-between; gap:8px; margin:12px 0; }
  .items { border:1px solid var(--border); border-radius:7px; max-height:420px; overflow-y:auto; }
  .item { display:flex; align-items:flex-start; gap:13px; border-bottom:1px solid var(--border); margin:0; padding:13px; cursor:pointer; }
  .item:last-child { border-bottom:0; }
  .item:hover { background:#342d30; }
  .item.selected { background:#402d33; }
  .item input { margin-top:3px; }
  .item-details { min-width:0; overflow-wrap:anywhere; }
  small { display:block; margin-top:4px; color:var(--muted); font-size:12px; }
  strong { color:var(--text); font-size:13px; }
  .checkbox-label { display:flex; gap:12px; align-items:flex-start; margin:0; }
  .option { border:1px solid var(--border); border-radius:8px; padding:14px; background:var(--surface); }
  .muted { color:var(--muted); margin:9px 0 0; font-size:12px; }
  .empty { padding:28px 15px; text-align:center; color:var(--muted); font-size:13px; }
  .error { border:1px solid #78434a; background:#392629; color:#f2a3aa; padding:12px; border-radius:6px; font-size:13px; }
</style>