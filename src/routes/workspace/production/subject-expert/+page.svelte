<script>
  import { getContext, onMount } from 'svelte';
  import { send } from '$lib/send';
  import SubjectExpertReview from '../../components/SubjectExpertReview.svelte';

  const { account, courses, selectedCourse } = getContext('workspace');

  let production = null, currentCourseId = null;
  let mounted = false, loading = false, busy = false;
  let query = '', chapter = 'all', order = 'syllabus';
  let selectedSlug = null, notice = '', error = '', reviewError = '';
  let loadSequence = 0, actionSequence = 0;

  $: course = $courses.find(c => c.slug === $selectedCourse) ?? null;
  $: groups = production?.groups ?? [];
  $: permissions = production?.course.permissions ?? [];
  $: canReview = permissions.includes('expertReview');

  $: if (mounted) changeCourse(course?.id ?? null);

  $: pending = canReview ? groups.flatMap(group =>
    group.decks
      .filter(deck => deck.activeVersion?.status === 'EXPERT_REVIEW' &&
        deck.activeVersion.authorId !== $account?.id)
      .map(deck => ({ ...deck, group, version: deck.activeVersion }))
  ) : [];

  $: visible = pending.filter(p =>
    (!query.trim() || p.title.toLowerCase().includes(query.trim().toLowerCase())) &&
    (chapter === 'all' || p.group.slug === chapter)
  ).sort((a, b) => {
    if (order === 'submitted') return new Date(b.version.submittedAt) - new Date(a.version.submittedAt);
    if (order === 'title') return a.title.localeCompare(b.title);
    return a.group.sortOrder - b.group.sortOrder || a.sortOrder - b.sortOrder;
  });

  $: selected = pending.find(p => p.slug === selectedSlug) ?? null;

  onMount(() => { mounted = true; });

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi', month: 'short', day: 'numeric',
    year: 'numeric', hour: 'numeric', minute: '2-digit'
  });

  const date = value => value ? formatter.format(new Date(value)) : '—';
  const versionName = v => 'Version ' + String(v.number).padStart(3, '0');

  function changeCourse(courseId) {
    if (courseId === currentCourseId) return;

    currentCourseId = courseId;
    actionSequence++;
    production = null;
    selectedSlug = null;
    chapter = 'all';
    error = ''; reviewError = ''; notice = '';
    busy = false;

    if (courseId) loadProduction(courseId);
    else { loadSequence++; loading = false; }
  }

  async function loadProduction(courseId = currentCourseId) {
    if (!courseId) return;
    const sequence = ++loadSequence;
    loading = true; error = '';

    try {
      const result = await send('teacher.workspace', 'getProduction', {
        courseId, status: 'EXPERT_REVIEW'
      });

      if (sequence === loadSequence) production = result;
    } catch (err) {
      if (sequence === loadSequence) error = err.message;
    } finally {
      if (sequence === loadSequence) loading = false;
    }
  }

  function openReview(p) {
    if (!canReview || busy) return;
    selectedSlug = p.slug;
    reviewError = ''; notice = '';
  }

  function closeReview() {
    if (busy) return;
    selectedSlug = null; reviewError = '';
  }

  async function saveDecision({ detail }) {
    if (busy || !canReview || !selected) return;
    reviewError = '';

    if (selected.version.id !== detail.versionId) {
      reviewError = 'This version is no longer available for review.';
      return;
    }

    const expertDecision = String(detail.expertDecision).toUpperCase();
    const expertOpinion = String(detail.expertOpinion ?? '').trim();

    if (!['PASS', 'FAIL'].includes(expertDecision)) {
      reviewError = 'Choose Pass or Fail.';
      return;
    }

    if (expertDecision === 'FAIL' && !expertOpinion) {
      reviewError = 'A failure reason is required.';
      return;
    }

    const sequence = ++actionSequence;
    const courseId = currentCourseId;
    const title = selected.title;
    const versionId = selected.version.id;

    busy = true;

    try {
      await send('teacher.workspace', 'expertReview', {
        courseId, versionId, expertDecision, expertOpinion
      });

      if (sequence !== actionSequence) return;

      notice = expertDecision === 'PASS'
        ? `${title} — Expert Pass. Ready for Deck Freeze.`
        : `${title} — Expert Fail. Returned for corrections.`;

      selectedSlug = null;
      await loadProduction(courseId);

    } catch (err) {
      if (sequence === actionSequence) reviewError = err.message;
    } finally {
      if (sequence === actionSequence) busy = false;
    }
  }
</script>

<svelte:head>
  <title>Subject Expert | Taleem Workspace</title>
</svelte:head>

<section class="page" aria-label="Subject Expert">
  {#if error}
    <div class="empty">
      <p>{error}</p>
      <button class="primary" on:click={() => loadProduction()}>Retry</button>
    </div>
  {:else if !course}
    <div class="empty">No course selected.</div>
  {:else if loading || !production}
    <div class="empty">Loading Expert Review queue...</div>
  {:else if selected}
    {#key selected.version.id}
      <SubjectExpertReview
        presentation={selected}
        version={selected.version}
        chapterTitle={selected.group.title}
        canReview={canReview && !busy}
        {reviewError}
        on:back={closeReview}
        on:decision={saveDecision}
      />
    {/key}
  {:else}
    <header class="page-header">
      <h1>Subject Expert</h1>
      <p>{production.course.title} · {pending.length} awaiting expert review</p>
    </header>

    {#if !canReview}
      <div class="empty">You do not have Expert Review permission for this course.</div>
    {:else}
      <div class="filters">
        <label class="search">
          <span aria-hidden="true">⌕</span>
          <input type="search" placeholder="Search presentations..."
            aria-label="Search presentations" bind:value={query}>
        </label>

        <select aria-label="Chapter" bind:value={chapter}>
          <option value="all">All chapters</option>
          {#each groups as g}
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
            <tr>
              <th>Presentation</th><th>Chapter</th><th>Active version</th>
              <th>Submitted</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {#each visible as p (p.slug)}
              <tr>
                <td class="presentation-title">{p.title}</td>
                <td>{p.group.title}</td>
                <td>{versionName(p.version)}</td>
                <td>{date(p.version.submittedAt)}</td>
                <td>
                  <button class="primary small" disabled={busy}
                    on:click={() => openReview(p)}>Review</button>
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="5" class="empty">
                  {pending.length ? 'No presentations match your filters.'
                    : 'No presentations awaiting Expert Review.'}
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
  .page { --bg:#0b121a; --panel:#111b25; --border:#293746; --muted:#aab8c7; --cyan:#0bcae5; color:#edf3fb; background:var(--bg); min-height:100%; padding:24px 26px; font:14px/1.45 system-ui,sans-serif; }
  * { box-sizing:border-box; }
  .page-header { margin-bottom:24px; }
  h1 { font-size:32px; line-height:1.15; margin:0 0 4px; }
  p { margin:0; color:var(--muted); }
  button,input,select { font:inherit; color:inherit; }
  button { cursor:pointer; border:1px solid transparent; background:transparent; border-radius:6px; }
  button:disabled { opacity:.4; cursor:not-allowed; }
  .primary { background:var(--cyan); color:#05212c; font-weight:700; padding:10px 17px; }
  .small { padding:6px 16px; }
  .filters { display:grid; grid-template-columns:minmax(240px,2fr) repeat(2,minmax(130px,1fr)); gap:16px; margin-bottom:22px; }
  input,select { min-width:0; width:100%; padding:10px 12px; border:1px solid #506174; border-radius:6px; background:#101b25; }
  select { color-scheme:dark; }
  .search { display:flex; align-items:center; border:1px solid #506174; border-radius:6px; background:#101b25; padding:0 13px; gap:10px; }
  .search span { font-size:24px; color:var(--muted); }
  .search input { border:0; background:none; padding:10px 0; }
  .list { overflow:auto; border:1px solid var(--border); max-height:calc(100vh - 240px); min-height:160px; }
  table { width:100%; border-collapse:collapse; text-align:left; min-width:720px; }
  th { background:var(--panel); padding:12px; }
  thead { position:sticky; top:0; z-index:3; }
  td { padding:11px 12px; border-bottom:1px solid var(--border); }
  td:last-child,th:last-child { text-align:right; }
  .presentation-title { font-weight:600; }
  .empty { padding:28px; color:var(--muted); text-align:center; }
  footer { color:var(--muted); padding:15px 4px; }
  .notice { background:#13384a; border:1px solid #27708d; border-radius:8px; padding:12px; display:flex; justify-content:space-between; align-items:center; }
  @media(max-width:850px) { .page { padding:18px; } .filters { grid-template-columns:1fr; } .list { max-height:none; } }
</style>