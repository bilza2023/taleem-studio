<script>
  import { createEventDispatcher } from 'svelte';
  import { goto } from '$app/navigation';
  import fixture from './presentation.json';

  const dispatch = createEventDispatcher();
  export let data = fixture;

  let presentations = [], query = '', chapter = 'all', contentFilter = 'all', order = 'syllabus';
  let expanded = new Set(['p-006']), modal = null, jsonText = '', error = '', notice = '';

  $: presentations = structuredClone(data.presentations);
  $: canEditor = data.capabilities?.editor === true;
  $: canJsonInsert = data.capabilities?.jsonInsert === true;
  $: canSubmit = data.capabilities?.submit === true;
  $: hooks = Object.fromEntries(data.syllabus.map(h => [h.slug, h]));
  $: chapters = Object.fromEntries(data.chapters.map(g => [g.slug, g]));
  $: pending = presentations.map(p => ({ ...p, draft: activeDraft(p) })).filter(p => p.draft);

  $: visible = pending.filter(p =>
    (!query.trim() || p.title.toLowerCase().includes(query.trim().toLowerCase())) &&
    (chapter === 'all' || hooks[p.syllabusSlug]?.groupSlug === chapter) &&
    (contentFilter === 'all' || (contentFilter === 'ready' ? validBody(p.draft.body) : !validBody(p.draft.body)))
  ).sort((a, b) => {
    if (order === 'edited') return new Date(b.draft.updatedAt) - new Date(a.draft.updatedAt);
    if (order === 'title') return a.title.localeCompare(b.title);
    const ah = hooks[a.syllabusSlug], bh = hooks[b.syllabusSlug];
    return (chapters[ah?.groupSlug]?.sortOrder ?? 999) - (chapters[bh?.groupSlug]?.sortOrder ?? 999)
      || (ah?.sortOrder ?? 999) - (bh?.sortOrder ?? 999) || a.title.localeCompare(b.title);
  });

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi', month: 'short', day: 'numeric',
    year: 'numeric', hour: 'numeric', minute: '2-digit'
  });

  const date = value => value ? formatter.format(new Date(value)) : '—';
  const versionName = v => 'Version ' + String(v.number).padStart(3, '0');

  function activeDraft(p) {
    if (!p || p.frozenVersionId) return null;
    const v = p.versions.find(v => v.id === p.activeVersionId);
    return v && !v.submittedAt && !v.expertDecision && !v.productionRejectedAt ? v : null;
  }

  function slides(body) {
    try {
      const b = typeof body === 'string' ? JSON.parse(body) : body;
      const list = b?.deck ?? b?.slides;
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }

  function validBody(body) {
    const list = slides(body);
    return list.length > 0 && list.every(s =>
      s && typeof s === 'object' && !Array.isArray(s) &&
      typeof s.type === 'string' && s.type.trim()
    );
  }

  function history(p) {
    return p.versions.filter(v => v.id !== p.activeVersionId).sort((a, b) => b.number - a.number);
  }

  function historyStatus(v) {
    if (v.productionRejectedAt) return 'Production rejected';
    if (v.expertDecision === 'fail') return 'Expert failed';
    if (v.expertDecision === 'pass') return 'Expert passed';
    return 'History';
  }

  function toggle(id) {
    const next = new Set(expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    expanded = next;
  }

  function current(p, v) {
    const found = presentations.find(x => x.id === p.id);
    return activeDraft(found)?.id === v.id ? activeDraft(found) : null;
  }

  function openAction(mode, p, v) {
    if (mode !== 'history' && !current(p, v)) return;

    if (mode === 'editor') {
      if (canEditor) goto('/workspace/decks/editor?' + new URLSearchParams({
        presentationId: p.id, versionId: v.id
      }));
      return;
    }

    if (mode === 'preview') {
      dispatch('action', {
        action: 'Preview', presentationId: p.id, versionId: v.id, body: v.body
      });
      notice = 'Preview requested for ' + p.title + ' · ' + versionName(v) + '. Connect the existing player preview handler.';
      return;
    }

    if ((mode === 'json' && !canJsonInsert) ||
        (mode === 'submit' && (!canSubmit || !validBody(v.body)))) return;

    modal = { mode, presentation: p, version: v };
    jsonText = typeof v.body === 'string' ? v.body : v.body ? JSON.stringify(v.body, null, 2) : '';
    error = '';
  }

  function closeModal() {
    modal = null; jsonText = ''; error = '';
  }

  function saveDraft(action, patch) {
    const p = modal.presentation, v = current(p, modal.version);
    if (!v) { error = 'This version is no longer editable.'; return; }

    const updatedAt = new Date().toISOString();
    const version = { ...v, ...patch, updatedAt };

    presentations = presentations.map(x => x.id === p.id
      ? { ...x, updatedAt, versions: x.versions.map(y => y.id === v.id ? version : y) }
      : x);

    dispatch('change', { action, presentationId: p.id, versionId: v.id, version });

    notice = action === 'submitForExpertReview'
      ? p.title + ' · ' + versionName(v) + ' submitted for Expert Review.'
      : p.title + ' · Deck JSON saved.';

    closeModal();
  }

  function saveJSON() {
    if (!canJsonInsert) return;
    try {
      const body = JSON.parse(jsonText);
      if (!validBody(body)) throw new Error('Deck JSON must contain a non-empty deck or slides array with a type on every slide.');
      saveDraft('saveDeck', { body });
    } catch (e) { error = e.message; }
  }

  function submit() {
    if (!canSubmit) return;
    const v = current(modal.presentation, modal.version);
    if (!v || !validBody(v.body)) {
      error = 'The active version has no valid deck content.';
      return;
    }
    saveDraft('submitForExpertReview', { submittedAt: new Date().toISOString() });
  }
</script>

<svelte:window on:keydown={e => { if (e.key === 'Escape' && modal) closeModal(); }} />

<section class="page" aria-label="Presentations">
  <header class="page-header">
    <div>
      <h1>Presentations</h1>
      <p>{data.course.title} · {pending.length} in editing</p>
    </div>
  </header>

  <div class="filters">
    <label class="search">
      <span aria-hidden="true">⌕</span>
      <input type="search" placeholder="Search presentations..."
        aria-label="Search presentations" bind:value={query}>
    </label>

    <select aria-label="Chapter" bind:value={chapter}>
      <option value="all">All chapters</option>
      {#each data.chapters as g}
        <option value={g.slug}>{g.title}</option>
      {/each}
    </select>

    <select aria-label="Content status" bind:value={contentFilter}>
      <option value="all">All drafts</option>
      <option value="empty">Needs content</option>
      <option value="ready">Has content</option>
    </select>

    <select aria-label="Display order" bind:value={order}>
      <option value="syllabus">Syllabus order</option>
      <option value="edited">Last edited</option>
      <option value="title">Title A–Z</option>
    </select>
  </div>

  <div class="list">
    <table aria-label="Presentations">
      <thead>
        <tr>
          <th>Presentation</th><th>Chapter</th><th>Active version</th>
          <th>Status</th><th>Last edited</th>
        </tr>
      </thead>
      <tbody>
        {#each visible as p (p.id)}
          <tr class:active={expanded.has(p.id)}>
            <td>
              <button class="expand" aria-expanded={expanded.has(p.id)}
                on:click={() => toggle(p.id)}>
                <span class:down={expanded.has(p.id)} class="chevron">›</span>
                {p.title}
              </button>
            </td>
            <td>{chapters[hooks[p.syllabusSlug]?.groupSlug]?.title ?? '—'}</td>
            <td>{versionName(p.draft)}</td>
            <td>
              <span class="badge" class:ready={validBody(p.draft.body)}>
                {validBody(p.draft.body) ? 'Has content' : 'Needs content'}
              </span>
            </td>
            <td>{date(p.draft.updatedAt)}</td>
          </tr>

          {#if expanded.has(p.id)}
            <tr class="detail">
              <td colspan="5">
                <div class="version-panel">
                  <div class="version-header">
                    <strong>Active version</strong>
                    <span class="muted">{slides(p.draft.body).length} slides</span>
                  </div>

                  <div class="version-row">
                    <strong>{versionName(p.draft)}</strong>
                    <div class="version-actions">
                      {#if canEditor}
                        <button class="outline neutral"
                          on:click={() => openAction('editor', p, p.draft)}>✎ Editor</button>
                      {/if}
                      {#if canJsonInsert}
                        <button class="outline"
                          on:click={() => openAction('json', p, p.draft)}>JSON Insert</button>
                      {/if}
                      <button class="outline neutral" disabled={!validBody(p.draft.body)}
                        on:click={() => openAction('preview', p, p.draft)}>▷ Preview</button>
                      {#if canSubmit}
                        <button class="primary small" disabled={!validBody(p.draft.body)}
                          on:click={() => openAction('submit', p, p.draft)}>Submit</button>
                      {/if}
                    </div>
                  </div>

                  {#if history(p).length}
                    <div class="version-header">
                      <strong>History ({history(p).length})</strong>
                      <span class="muted">Read only</span>
                    </div>

                    {#each history(p) as v (v.id)}
                      <div class="history-row">
                        <div>
                          <strong>{versionName(v)}</strong>
                          <span class="badge historical">{historyStatus(v)}</span>
                          {#if v.expertOpinion}<p>{v.expertOpinion}</p>{/if}
                          {#if v.productionOpinion}<p>{v.productionOpinion}</p>{/if}
                        </div>
                        <span class="muted">{date(v.submittedAt ?? v.updatedAt)}</span>
                        <button class="outline neutral"
                          on:click={() => openAction('history', p, v)}>View JSON</button>
                      </div>
                    {/each}
                  {/if}
                </div>
              </td>
            </tr>
          {/if}
        {:else}
          <tr><td colspan="5" class="empty">No active drafts match your filters.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>

  <footer>{visible.length} of {pending.length} drafts</footer>

  {#if notice}
    <div class="notice" role="status">
      {notice}<button aria-label="Dismiss" on:click={() => notice = ''}>×</button>
    </div>
  {/if}

  {#if modal}
    <div class="overlay">
      <section class="dialog" role="dialog" aria-modal="true"
        aria-label={modal.mode === 'submit' ? 'Submit for Expert Review' : 'Deck JSON'}>

        <h2>{modal.mode === 'submit' ? 'Submit for Expert Review' : modal.mode === 'history' ? 'Version history' : 'JSON Insert'}</h2>
        <p>{modal.presentation.title} · {versionName(modal.version)}</p>

        {#if modal.mode === 'submit'}
          <p class="warning">Submission locks this version permanently and moves it to Expert Review. Continue?</p>
        {:else if modal.mode === 'history'}
          <textarea aria-label="Read-only deck JSON" readonly value={jsonText} rows="19"></textarea>
        {:else}
          <textarea aria-label="Deck JSON" bind:value={jsonText} rows="19"
            placeholder="Paste your deck JSON here..." spellcheck="false"></textarea>
        {/if}

        {#if error}<div class="error" role="alert">{error}</div>{/if}

        <div class="dialog-actions">
          <button class="outline neutral" on:click={closeModal}>
            {modal.mode === 'history' ? 'Close' : 'Cancel'}
          </button>
          {#if modal.mode === 'json'}
            <button class="primary" disabled={!jsonText.trim()} on:click={saveJSON}>Save JSON</button>
          {:else if modal.mode === 'submit'}
            <button class="primary" on:click={submit}>Confirm Submit</button>
          {/if}
        </div>
      </section>
    </div>
  {/if}
</section>

<style>
  .page { --bg:#0b121a; --panel:#111b25; --border:#293746; --muted:#aab8c7; --cyan:#0bcae5; color:#edf3fb; background:var(--bg); min-height:100%; padding:24px 26px; box-sizing:border-box; font:14px/1.45 system-ui,sans-serif; }
  * { box-sizing:border-box; }
  .page-header { margin-bottom:24px; }
  h1 { font-size:32px; line-height:1.15; margin:0 0 4px; letter-spacing:-.6px; }
  p { margin:0; color:var(--muted); }
  button,input,select,textarea { font:inherit; color:inherit; }
  button { cursor:pointer; border:1px solid transparent; background:transparent; border-radius:6px; white-space:nowrap; }
  button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
  .primary { background:var(--cyan); color:#05212c; font-weight:700; padding:10px 17px; }
  .primary:hover:not(:disabled) { background:#55e7fa; }
  button:disabled { opacity:.4; cursor:not-allowed; }
  .small { padding:5px 14px; }
  .filters { display:grid; grid-template-columns:minmax(240px,2.15fr) repeat(3,minmax(130px,1fr)); gap:16px; margin-bottom:22px; }
  input,select,textarea { min-width:0; width:100%; padding:10px 12px; border:1px solid #506174; border-radius:6px; background:#101b25; }
  select { color-scheme:dark; }
  .search { display:flex; align-items:center; border:1px solid #506174; border-radius:6px; background:#101b25; padding:0 13px; gap:10px; }
  .search span { font-size:24px; color:var(--muted); }
  .search input { border:0; background:none; padding:10px 0; }
  .list { overflow:auto; border:1px solid var(--border); max-height:calc(100vh - 240px); min-height:220px; }
  table { width:100%; border-collapse:collapse; text-align:left; min-width:780px; }
  th { background:var(--panel); font-weight:700; padding:10px 12px; }
  .list>table>thead { position:sticky; top:0; z-index:3; }
  th:first-child { width:34%; }
  th:nth-child(2) { width:22%; }
  td { padding:9px 12px; border-bottom:1px solid var(--border); }
  .active { background:#063653; }
  .expand { display:flex; align-items:center; gap:14px; text-align:left; font-weight:600; padding:0 3px; width:100%; white-space:normal; }
  .chevron { font-size:26px; line-height:16px; display:inline-block; width:17px; transform-origin:center; }
  .chevron.down { transform:rotate(90deg); }
  .detail>td { background:#0d1720; padding:10px 20px 17px 24px; }
  .version-panel { border:1px solid #465565; border-radius:8px; overflow:hidden; }
  .version-header { padding:8px 12px; display:flex; justify-content:space-between; align-items:center; background:#1b2937; }
  .version-row,.history-row { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:10px 12px; border-top:1px solid var(--border); }
  .version-actions { display:flex; gap:9px; align-items:center; flex-wrap:wrap; }
  .history-row>div { flex:1; }
  .history-row p { margin-top:6px; }
  .outline { border:1px solid #22d5ea; color:#4cdef0; padding:5px 12px; }
  .neutral { border-color:#8c9cae; color:#edf3fb; }
  .outline:hover:not(:disabled) { background:#17495b; }
  .muted { color:var(--muted); font-size:12px; }
  .badge { display:inline-block; background:#413621; color:#e9c97f; padding:3px 8px; border-radius:5px; font-size:12px; }
  .badge.ready { background:#173e38; color:#a8e5c8; }
  .badge.historical { margin-left:10px; background:#32333b; color:#c9cad2; }
  .empty { padding:28px; color:var(--muted); text-align:center; }
  footer { color:var(--muted); padding:15px 4px; }
  .notice { background:#13384a; border:1px solid #27708d; border-radius:8px; padding:12px; display:flex; justify-content:space-between; gap:16px; align-items:center; }
  .notice button { font-size:20px; }
  .overlay { position:fixed; inset:0; z-index:100; background:#000a; display:grid; place-items:center; padding:20px; }
  .dialog { width:min(820px,100%); max-height:90vh; overflow:auto; border:1px solid #405465; background:#101b25; border-radius:12px; padding:24px; box-shadow:0 18px 60px #0008; }
  h2 { margin:0 0 8px; }
  textarea { margin:16px 0 0; font:13px/1.5 monospace; resize:vertical; min-height:120px; }
  .warning { margin:18px 0; color:#e9c97f; }
  .error { color:#f4a5ad; margin:10px 0; }
  .dialog-actions { display:flex; justify-content:flex-end; gap:10px; margin-top:16px; }
  @media(max-width:850px) {
    .page { padding:18px; }
    .filters { grid-template-columns:1fr 1fr; gap:10px; }
    .list { max-height:none; }
    h1 { font-size:27px; }
  }
  @media(max-width:480px) {
    .filters { grid-template-columns:1fr; }
  }
</style>