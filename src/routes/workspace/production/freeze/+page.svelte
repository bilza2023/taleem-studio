<script>
  import { getContext, onMount } from 'svelte';
  import { send } from '$lib/send';
  import FreezeReview from './FreezeReview.svelte';

  const { courses, selectedCourse } = getContext('workspace');

  let production = null, currentCourseId = null;
  let mounted = false, loading = false, busy = false;
  let selectedSlug = null, notice = '', error = '', reviewError = '';
  let loadSequence = 0, actionSequence = 0;

  $: course = $courses.find(c => c.slug === $selectedCourse) ?? null;
  $: permissions = production?.course.permissions ?? [];
  $: canFreeze = permissions.includes('freezeDeck');
  $: canReject = permissions.includes('rejectFreeze');

  $: if (mounted) changeCourse(course?.id ?? null);

  $: pending = canFreeze || canReject
    ? (production?.groups ?? []).flatMap(group =>
        group.decks
          .filter(deck => deck.activeVersion?.status === 'FREEZE_REVIEW' &&
            deck.activeVersion.expertDecision === 'PASS')
          .map(deck => ({ ...deck, group, version: deck.activeVersion }))
      )
    : [];

  $: selected = pending.find(p => p.slug === selectedSlug) ?? null;

  onMount(() => { mounted = true; });

  function changeCourse(courseId) {
    if (courseId === currentCourseId) return;

    currentCourseId = courseId;
    actionSequence++;
    production = null;
    selectedSlug = null;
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
        courseId, status: 'FREEZE_REVIEW'
      });

      if (sequence === loadSequence) production = result;
    } catch (err) {
      if (sequence === loadSequence) error = err.message;
    } finally {
      if (sequence === loadSequence) loading = false;
    }
  }

  function openReview(p) {
    if (busy || (!canFreeze && !canReject)) return;
    selectedSlug = p.slug;
    reviewError = ''; notice = '';
  }

  function back() {
    if (busy) return;
    selectedSlug = null;
    reviewError = '';
  }

  async function saveDecision({ detail }) {
    if (busy || !selected) return;

    reviewError = '';

    if (selected.version.id !== detail.versionId) {
      reviewError = 'This version is no longer available for review.';
      return;
    }

    const action = detail.decision === 'freeze' ? 'freezeDeck'
      : detail.decision === 'reject' ? 'rejectFreeze' : null;

    if (!action || !permissions.includes(action)) {
      reviewError = 'Permission denied.';
      return;
    }

    const productionOpinion = String(detail.productionOpinion ?? '').trim();

    if (action === 'rejectFreeze' && !productionOpinion) {
      reviewError = 'Please provide a production rejection reason.';
      return;
    }

    const sequence = ++actionSequence;
    const courseId = currentCourseId;
    const title = selected.title;
    const versionId = selected.version.id;

    busy = true;

    try {
      await send('teacher.workspace', action, {
        courseId, versionId, productionOpinion
      });

      if (sequence !== actionSequence) return;

      notice = action === 'freezeDeck'
        ? `${title} — Deck frozen. Ready for Recording Studio.`
        : `${title} — Returned for corrections.`;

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
  <title>Deck Freeze | Taleem Workspace</title>
</svelte:head>

<section class="page">
  {#if error}
    <div class="empty">
      <p>{error}</p>
      <button class="primary" on:click={() => loadProduction()}>Retry</button>
    </div>

  {:else if !course}
    <div class="empty">No course selected.</div>

  {:else if loading || !production}
    <div class="empty">Loading Freeze queue...</div>

  {:else if selected}
    {#key selected.version.id}
      <FreezeReview
        presentation={selected}
        version={selected.version}
        {canFreeze}
        {canReject}
        {busy}
        error={reviewError}
        on:back={back}
        on:decision={saveDecision}
      />
    {/key}

  {:else}
    <header>
      <h1>Deck Freeze</h1>
      <p>{production.course.title} · {pending.length} ready for Freeze</p>
    </header>

    {#if !canFreeze && !canReject}
      <div class="empty">You do not have Freeze Review permission for this course.</div>
    {:else}
      <div class="list">
        <table aria-label="Deck Freeze queue">
          <thead>
            <tr>
              <th>Presentation</th>
              <th>Chapter</th>
              <th>Version</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {#each pending as p (p.slug)}
              <tr>
                <td class="title">{p.title}</td>
                <td>{p.group.title}</td>
                <td>Version {String(p.version.number).padStart(3, '0')}</td>
                <td>
                  <button class="primary" disabled={busy}
                    on:click={() => openReview(p)}>Review</button>
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="4" class="empty">No presentations awaiting Freeze.</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    {#if notice}
      <div class="notice" role="status">{notice}</div>
    {/if}
  {/if}
</section>

<style>
  .page { background:#0b121a; color:#edf3fb; padding:24px 26px; min-height:100%; font:14px/1.45 system-ui,sans-serif; }
  * { box-sizing:border-box; }
  header { margin-bottom:24px; }
  h1 { font-size:32px; margin:0 0 4px; }
  p { margin:0; color:#aab8c7; }
  button { font:inherit; cursor:pointer; border:1px solid #465565; background:transparent; color:inherit; border-radius:6px; padding:8px 16px; }
  button:disabled { opacity:.4; cursor:not-allowed; }
  .primary { background:#0bcae5; color:#05212c; font-weight:700; }
  .primary:hover:not(:disabled) { background:#55e7fa; }
  .list { overflow:auto; border:1px solid #293746; }
  table { width:100%; border-collapse:collapse; min-width:650px; text-align:left; }
  th { background:#111b25; padding:12px; }
  td { padding:12px; border-bottom:1px solid #293746; }
  td:last-child,th:last-child { text-align:right; }
  .title { font-weight:600; }
  .empty { padding:28px; color:#aab8c7; text-align:center; }
  .empty button { margin-top:12px; }
  .notice { margin-top:16px; background:#13384a; border:1px solid #27708d; border-radius:6px; padding:12px; }
</style>