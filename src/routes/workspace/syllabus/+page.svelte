<script>
  import { getContext, onMount } from 'svelte';
  import { Plus, Layers } from 'lucide-svelte';
  import { send } from '$lib/send';
  import GroupList from './GroupList.svelte';
  import DeckList from './DeckList.svelte';
  import SyllabusDialog from './SyllabusDialog.svelte';

  const { account, courses, selectedCourse, refreshCourses } = getContext('workspace');

  let groups = [], permissions = [];
  let selectedGroupId = null, currentCourseId = null;
  let mounted = false, loading = false, busy = false;
  let dialog = null, error = '', actionError = '', notice = '';
  let loadSequence = 0;

  $: course = $courses.find(c => c.slug === $selectedCourse) ?? null;
  $: selectedGroup = groups.find(g => g.id === selectedGroupId) ?? null;
  $: deckCount = groups.reduce((count, g) => count + g.decks.length, 0);
  $: isSuper = $account?.accountType === 'SUPER';

  onMount(() => { mounted = true; });

  $: if (mounted) changeCourse(course?.id ?? null);

  function changeCourse(courseId) {
    if (courseId === currentCourseId) return;

    currentCourseId = courseId;
    groups = [];
    permissions = [];
    selectedGroupId = null;
    error = '';
    actionError = '';
    notice = '';

    if (courseId) loadSyllabus(courseId);
    else {
      loadSequence++;
      loading = false;
    }
  }

  async function loadSyllabus(courseId, preferredGroupId = selectedGroupId) {
    const sequence = ++loadSequence;
    loading = true;
    error = '';

    try {
      const result = await send('teacher.workspace', 'getSyllabus', { courseId });

      if (sequence !== loadSequence) return;

      groups = result.groups;
      permissions = result.course.permissions;

      selectedGroupId = groups.some(g => g.id === preferredGroupId)
        ? preferredGroupId
        : groups[0]?.id ?? null;

    } catch (err) {
      if (sequence === loadSequence) error = err.message;
    } finally {
      if (sequence === loadSequence) loading = false;
    }
  }

  function handleAction({ detail }) {
    if (busy) return;

    actionError = '';
    notice = '';

    if (['reorderGroups', 'reorderDecks'].includes(detail.action))
      runAction(detail);
    else
      dialog = detail;
  }

  async function runAction(detail) {
    if (busy) return;

    const {
      action, group, deck, title, slug,
      groupIds, deckSlugs, targetCourseId, targetGroupId
    } = detail;

    const courseId = course?.id;
    let module = 'teacher.workspace';
    let data;

    if (action === 'createCourse') {
      if (!isSuper) return;
    } else if (!courseId || !permissions.includes(action)) {
      actionError = 'Permission denied';
      return;
    }

    switch (action) {
      case 'createCourse':
        module = 'super.workspace';
        data = { title, slug };
        break;

      case 'createGroup':
        data = { courseId, title, slug };
        break;

      case 'updateGroup':
        data = { courseId, groupId: group.id, title };
        break;

      case 'deleteGroup':
        data = { courseId, groupId: group.id };
        break;

      case 'reorderGroups':
        data = { courseId, groupIds };
        break;

      case 'createDeck':
        data = { courseId, groupId: group.id, title, slug };
        break;

      case 'updateDeck':
        data = { courseId, librarySlug: deck.slug, title };
        break;

      case 'deleteDeck':
        data = { courseId, librarySlug: deck.slug };
        break;

      case 'reorderDecks':
        data = { courseId, groupId: group.id, deckSlugs };
        break;

      case 'copyDeck':
        data = {
          sourceCourseId: courseId,
          sourceVersionId: deck.activeVersionId,
          targetCourseId, targetGroupId,
          slug, title: deck.title
        };
        break;

      case 'moveDeck':
        data = {
          sourceCourseId: courseId,
          targetCourseId, targetGroupId,
          librarySlug: deck.slug
        };
        break;

      default:
        actionError = 'Unknown Action';
        return;
    }

    busy = true;
    actionError = '';
    notice = '';

    try {
      let result;

      try {
        result = await send(module, action, data);
      } catch (err) {
        actionError = err.message;
        return;
      }

      dialog = null;
      notice = 'Changes saved successfully.';

      if (action === 'createCourse') {
        await refreshCourses(result.slug);
      } else if (currentCourseId === courseId) {
        await loadSyllabus(
          courseId,
          action === 'createGroup' ? result.id : selectedGroupId
        );
      }

    } catch (err) {
      actionError = `Saved, but refresh failed: ${err.message}`;
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Syllabus | Taleem Workspace</title>
</svelte:head>

<section class="syllabus">
  <header class="heading">
    <div>
      <h1><Layers size={28}/> Syllabus</h1>

      {#if course}
        <p>{course.title} · {groups.length} chapters · {deckCount} decks</p>
      {/if}
    </div>

    {#if isSuper}
      <button class="primary" disabled={busy} on:click={() => {
        actionError = '';
        dialog = { action: 'createCourse' };
      }}>
        <Plus size={18}/> Create Course
      </button>
    {/if}
  </header>

  {#if notice}<div class="notice" role="status">{notice}</div>{/if}
  {#if actionError && !dialog}<div class="error" role="alert">{actionError}</div>{/if}

  {#if error}
    <div class="empty">
      <p>{error}</p>
      <button class="outline" on:click={() => loadSyllabus(course.id)}>Retry</button>
    </div>

  {:else if loading}
    <div class="empty">Loading syllabus...</div>

  {:else if !course}
    <div class="empty">
      <Layers size={36}/>
      <h2>No courses available</h2>
      <p>{isSuper ? 'Create your first course to begin.' : 'You have not been assigned any courses.'}</p>
    </div>

  {:else}
    <div class="syllabus-grid">
      <GroupList
        {groups}
        {selectedGroupId}
        {permissions}
        {busy}
        on:select={event => selectedGroupId = event.detail}
        on:action={handleAction}
      />

      <DeckList
        group={selectedGroup}
        {permissions}
        {busy}
        on:action={handleAction}
      />
    </div>
  {/if}
</section>

{#if dialog}
  <SyllabusDialog
    request={dialog}
    {course}
    courses={$courses}
    {busy}
    error={actionError}
    on:cancel={() => { dialog = null; actionError = ''; }}
    on:submit={event => runAction(event.detail)}
  />
{/if}

<style>
  .syllabus { display: flex; flex-direction: column; gap: 24px; }
  .heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  h1 { display: flex; align-items: center; gap: 12px; font-size: 30px; margin: 0; color: #f1f5f9; }
  .heading p { color: #94a3b8; font-size: 14px; margin: 10px 0 0; }
  .syllabus-grid { display: grid; grid-template-columns: minmax(230px, 290px) minmax(0, 1fr); gap: 20px; align-items: start; }
  button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; border: 1px solid transparent; border-radius: 6px; cursor: pointer; font: inherit; padding: 11px 16px; }
  .primary { background: #0bcae5; color: #05212c; font-weight: 650; white-space: nowrap; }
  .outline { background: transparent; color: #e2e8f0; border-color: #344152; }
  button:disabled { opacity: .4; cursor: default; }
  .empty { min-height: 320px; border: 1px dashed #344152; border-radius: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 12px; color: #94a3b8; }
  .empty h2, .empty p { margin: 0; }
  .empty h2 { font-size: 20px; color: #e2e8f0; }
  .notice, .error { padding: 12px 16px; border-radius: 6px; font-size: 14px; }
  .notice { background: #173e38; color: #a8e5c8; }
  .error { background: #392629; color: #f4a5ad; }

  @media (max-width: 850px) {
    .syllabus-grid { grid-template-columns: 1fr; }
  }
</style>