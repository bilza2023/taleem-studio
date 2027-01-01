<script>
  import SubjectExpertReview from '../../components/SubjectExpertReview.svelte';
  import fixture from '../../components/subjectExpert.json';

  export let data = {};
  let presentations = [], query = '', chapter = 'all', order = 'syllabus';
  let selectedId = null, notice = '', reviewError = '';

  $: source = Array.isArray(data?.presentations) ? data : fixture;
  $: presentations = structuredClone(source.presentations);
  $: canReview = source.capabilities?.expertReview === true;
  $: teacherId = source.currentTeacherId ?? null;
  $: hooks = Object.fromEntries((source.syllabus ?? []).map(h => [h.slug, h]));
  $: chapters = Object.fromEntries((source.chapters ?? []).map(g => [g.slug, g]));
  $: pending = canReview ? presentations.map(p => ({ ...p, version: pendingVersion(p, teacherId) })).filter(p => p.version) : [];

  $: visible = pending.filter(p =>
    (!query.trim() || p.title.toLowerCase().includes(query.trim().toLowerCase())) &&
    (chapter === 'all' || hooks[p.syllabusSlug]?.groupSlug === chapter)
  ).sort((a, b) => {
    if (order === 'submitted') return new Date(b.version.submittedAt) - new Date(a.version.submittedAt);
    if (order === 'title') return a.title.localeCompare(b.title);
    const ah = hooks[a.syllabusSlug], bh = hooks[b.syllabusSlug];
    return (chapters[ah?.groupSlug]?.sortOrder ?? 999) - (chapters[bh?.groupSlug]?.sortOrder ?? 999)
      || (ah?.sortOrder ?? 999) - (bh?.sortOrder ?? 999) || a.title.localeCompare(b.title);
  });

  $: selected = pending.find(p => p.id === selectedId) ?? null;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone:'Asia/Karachi', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'
  });
  const date = value => value ? formatter.format(new Date(value)) : '—';
  const versionName = v => 'Version ' + String(v.number).padStart(3, '0');

  function pendingVersion(p, reviewerId) {
    if (!p || p.frozenVersionId) return null;
    const v = p.versions?.find(v => v.id === p.activeVersionId);
    if (!v?.submittedAt || v.expertDecision != null || v.productionRejectedAt) return null;
    if (reviewerId && v.authorId === reviewerId) return null;
    return v;
  }

  function openReview(p) {
    if (!canReview || !p.version) return;
    selectedId = p.id; reviewError = ''; notice = '';
  }

  function closeReview() { selectedId = null; reviewError = ''; }

  function saveDecision({ detail }) {
    reviewError = '';
    const p = presentations.find(p => p.id === detail.presentationId);
    const v = pendingVersion(p, teacherId);

    if (!canReview || selectedId !== p?.id || !v || v.id !== detail.versionId) {
      reviewError = 'This version is no longer available for review.'; return;
    }

    const expertDecision = detail.expertDecision;
    const expertOpinion = String(detail.expertOpinion ?? '').trim();

    if (!['pass', 'fail'].includes(expertDecision)) {
      reviewError = 'Choose Pass or Fail.'; return;
    }
    if (expertDecision === 'fail' && !expertOpinion) {
      reviewError = 'A failure reason is required.'; return;
    }

    // MOCK ONLY: Replace with authorized Expert Review API.
    // Both decisions enter Freeze stage. Neither creates a new version.
    const updatedAt = new Date().toISOString();
    const version = { ...v, expertDecision, expertOpinion, updatedAt };

    presentations = presentations.map(x => x.id === p.id
      ? { ...x, updatedAt, versions: x.versions.map(y => y.id === v.id ? version : y) }
      : x);

    notice = p.title + ' · ' + versionName(v) + ' — Expert ' +
      (expertDecision === 'pass' ? 'Pass' : 'Fail') + ' recorded. Awaiting Production Supervisor.';

    closeReview();
  }
</script>

<section class="page" aria-label="Subject Expert">
  {#if selected}
    {#key selected.version.id}
      <SubjectExpertReview presentation={selected} version={selected.version}
        chapterTitle={chapters[hooks[selected.syllabusSlug]?.groupSlug]?.title ?? ''}
        {canReview} {reviewError} on:back={closeReview} on:decision={saveDecision} />
    {/key}
  {:else}
    <header class="page-header">
      <h1>Subject Expert</h1>
      <p>{source.course?.title ?? 'Course'} · {pending.length} awaiting expert review</p>
    </header>

    {#if !canReview}
      <div class="empty" role="status">You do not have Expert Review capability for this course.</div>
    {:else}
      <div class="filters">
        <label class="search">
          <span aria-hidden="true">⌕</span>
          <input type="search" placeholder="Search presentations..." aria-label="Search presentations" bind:value={query}>
        </label>

        <select aria-label="Chapter" bind:value={chapter}>
          <option value="all">All chapters</option>
          {#each source.chapters ?? [] as g}
            <option value={g.slug}>{g.title}</option>
          {/each}
        </select>

        <select aria-label="Display order" bind:value={order}>
          <option value="syllabus">Syllabus order</option>
          <option value="submitted">Last submitted</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      <div class="list">
        <table aria-label="Presentations awaiting expert review">
          <thead>
            <tr><th>Presentation</th><th>Chapter</th><th>Active version</th><th>Submitted</th><th>Action</th></tr>
          </thead>
          <tbody>
            {#each visible as p (p.id)}
              <tr>
                <td class="presentation-title">{p.title}</td>
                <td>{chapters[hooks[p.syllabusSlug]?.groupSlug]?.title ?? '—'}</td>
                <td>{versionName(p.version)}</td>
                <td>{date(p.version.submittedAt)}</td>
                <td><button class="primary small" on:click={() => openReview(p)}>Review</button></td>
              </tr>
            {:else}
              <tr>
                <td colspan="5" class="empty">
                  {pending.length ? 'No presentations match your filters.' : 'No presentations awaiting Expert Review.'}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <footer>{visible.length} of {pending.length} awaiting review</footer>

      {#if notice}
        <div class="notice" role="status">
          {notice}<button aria-label="Dismiss" on:click={() => notice = ''}>×</button>
        </div>
      {/if}
    {/if}
  {/if}
</section>

<style>
  .page { --bg:#0b121a; --panel:#111b25; --border:#293746; --muted:#aab8c7; --cyan:#0bcae5; color:#edf3fb; background:var(--bg); min-height:100%; padding:24px 26px; box-sizing:border-box; font:14px/1.45 system-ui,sans-serif; }
  * { box-sizing:border-box; }
  .page-header { margin-bottom:24px; }
  h1 { font-size:32px; line-height:1.15; margin:0 0 4px; letter-spacing:-.6px; }
  p { margin:0; color:var(--muted); }
  button,input,select { font:inherit; color:inherit; }
  button { cursor:pointer; border:1px solid transparent; background:transparent; border-radius:6px; white-space:nowrap; }
  button:focus-visible,input:focus-visible,select:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
  .primary { background:var(--cyan); color:#05212c; font-weight:700; padding:10px 17px; }
  .primary:hover { background:#55e7fa; }
  .small { padding:6px 16px; }
  .filters { display:grid; grid-template-columns:minmax(240px,2.15fr) repeat(2,minmax(130px,1fr)); gap:16px; margin-bottom:22px; }
  input,select { min-width:0; width:100%; padding:10px 12px; border:1px solid #506174; border-radius:6px; background:#101b25; }
  select { color-scheme:dark; }
  .search { display:flex; align-items:center; border:1px solid #506174; border-radius:6px; background:#101b25; padding:0 13px; gap:10px; }
  .search span { font-size:24px; color:var(--muted); }
  .search input { border:0; background:none; padding:10px 0; }
  .list { overflow:auto; border:1px solid var(--border); max-height:calc(100vh - 240px); min-height:160px; }
  table { width:100%; border-collapse:collapse; text-align:left; min-width:720px; }
  th { background:var(--panel); font-weight:700; padding:12px; }
  thead { position:sticky; top:0; z-index:3; }
  th:first-child { width:34%; } th:nth-child(2) { width:22%; }
  td { padding:11px 12px; border-bottom:1px solid var(--border); }
  td:last-child,th:last-child { text-align:right; }
  tbody tr:hover { background:#111b25; }
  .presentation-title { font-weight:600; }
  .empty { padding:28px; color:var(--muted); text-align:center; }
  footer { color:var(--muted); padding:15px 4px; }
  .notice { background:#13384a; border:1px solid #27708d; border-radius:8px; padding:12px; display:flex; justify-content:space-between; gap:16px; align-items:center; }
  .notice button { font-size:20px; }
  @media(max-width:850px) { .page { padding:18px; } .filters { grid-template-columns:1fr 1fr; gap:10px; } .search { grid-column:1/-1; } .list { max-height:none; } h1 { font-size:27px; } }
  @media(max-width:480px) { .filters { grid-template-columns:1fr; } }
</style>