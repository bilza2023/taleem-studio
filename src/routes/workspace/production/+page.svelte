<script>
  import { getContext, onMount } from 'svelte';
  import { send } from '$lib/send';
  import Presentation from '../components/Presentation.svelte';

  const { courses, selectedCourse } = getContext('workspace');

  let production = null, currentCourseId = null;
  let mounted = false, error = '', loadSequence = 0;

  $: course = $courses.find(c => c.slug === $selectedCourse) ?? null;
  $: if (mounted) changeCourse(course?.id ?? null);

  onMount(() => { mounted = true; });

  function changeCourse(courseId) {
    if (courseId === currentCourseId) return;
    currentCourseId = courseId;
    production = null;
    error = '';

    if (courseId) loadProduction(courseId);
    else loadSequence++;
  }

  async function loadProduction(courseId = currentCourseId) {
    if (!courseId) return;
    const sequence = ++loadSequence;
    error = '';

    try {
      const result = await send('teacher.workspace', 'getProduction', {
        courseId, status: 'EDITING'
      });

      if (sequence === loadSequence) production = result;
    } catch (err) {
      if (sequence === loadSequence) error = err.message;
    }
  }
</script>

<svelte:head>
  <title>Presentations | Taleem Workspace</title>
</svelte:head>

{#if error}
  <div class="empty">
    <p>{error}</p>
    <button on:click={() => loadProduction()}>Retry</button>
  </div>
{:else if !course}
  <div class="empty">No course selected.</div>
{:else if !production}
  <div class="empty">Loading presentations...</div>
{:else}
  {#key course.id}
    <Presentation data={production} on:refresh={() => loadProduction()} />
  {/key}
{/if}

<style>
  .empty { min-height:320px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; border:1px dashed #344152; border-radius:8px; color:#94a3b8; }
  button { padding:9px 16px; border:1px solid #344152; border-radius:6px; background:transparent; color:#e2e8f0; cursor:pointer; }
</style>