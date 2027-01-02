<script>
  import { onMount, createEventDispatcher } from 'svelte';
  import { X } from 'lucide-svelte';
  import { send } from '$lib/send';

  export let request;
  export let course = null;
  export let courses = [];
  export let busy = false;
  export let error = '';

  const dispatch = createEventDispatcher();
  const action = request.action;

  const labels = {
    createCourse: 'Create Course',
    createGroup: 'Create Chapter',
    updateGroup: 'Rename Chapter',
    deleteGroup: 'Delete Chapter',
    createDeck: 'Create Deck',
    updateDeck: 'Rename Deck',
    deleteDeck: 'Delete Deck',
    copyDeck: 'Copy Deck',
    moveDeck: 'Move Deck'
  };

  const creating = action.startsWith('create');
  const renaming = action.startsWith('update');
  const deleting = action.startsWith('delete');
  const transferring = ['copyDeck', 'moveDeck'].includes(action);
  const subject = request.deck?.title ?? request.group?.title ?? '';

  let dialog;
  let title = renaming ? subject : '';
  let slug = action === 'copyDeck' ? `${request.deck.slug}-copy` : '';
  let targetCourseId = course?.id ?? null;
  let targetGroupId = null;
  let targetGroups = [], targetLoading = false, targetError = '';
  let loadSequence = 0;

  $: targetCourses = courses.filter(c => c.permissions?.includes(action));

  async function loadGroups() {
    const sequence = ++loadSequence;
    targetGroups = [];
    targetGroupId = null;
    targetError = '';
    if (!targetCourseId) return;

    targetLoading = true;

    try {
      const result = await send('teacher.workspace', 'getSyllabus', {
        courseId: targetCourseId
      });

      if (sequence !== loadSequence) return;

      targetGroups = result.groups.filter(g =>
        action !== 'moveDeck' || g.id !== request.group?.id
      );

      targetGroupId = targetGroups[0]?.id ?? null;
    } catch (err) {
      if (sequence === loadSequence) targetError = err.message;
    } finally {
      if (sequence === loadSequence) targetLoading = false;
    }
  }

  function cancel() {
    if (!busy) dispatch('cancel');
  }

  function submit() {
    if (busy) return;

    dispatch('submit', {
      ...request,
      title: title.trim(),
      slug: slug.trim(),
      targetCourseId,
      targetGroupId
    });
  }

  onMount(() => {
    dialog.showModal();
    if (transferring) loadGroups();
  });
</script>

<dialog bind:this={dialog} on:cancel={event => {
  event.preventDefault();
  cancel();
}}>
  <form on:submit|preventDefault={submit}>
    <header>
      <h2>{labels[action]}</h2>
      <button type="button" class="close" aria-label="Close dialog" disabled={busy} on:click={cancel}>
        <X size={20}/>
      </button>
    </header>

    <div class="body">
      {#if deleting}
        <p>Delete <strong>{subject}</strong>?</p>
        <p class="muted">This operation cannot be undone.</p>
      {/if}

      {#if creating || renaming}
        <label for="title">Title</label>
        <input id="title" bind:value={title} required disabled={busy} placeholder="Enter title"/>
      {/if}

      {#if creating || action === 'copyDeck'}
        <label for="slug">Slug</label>
        <input id="slug" bind:value={slug} required disabled={busy} placeholder="unique-identifier"/>
      {/if}

      {#if transferring}
        <p>Deck: <strong>{subject}</strong></p>

        <label for="target-course">Destination course</label>
        <select id="target-course" bind:value={targetCourseId} disabled={busy} on:change={() => loadGroups()}>
          {#each targetCourses as item}
            <option value={item.id}>{item.title}</option>
          {/each}
        </select>

        <label for="target-group">Destination chapter</label>
        <select id="target-group" bind:value={targetGroupId} required disabled={busy || targetLoading || !targetGroups.length}>
          {#if !targetGroups.length}
            <option value={null}>{targetLoading ? 'Loading...' : 'No chapters available'}</option>
          {/if}

          {#each targetGroups as group}
            <option value={group.id}>{group.title}</option>
          {/each}
        </select>
      {/if}

      {#if error || targetError}
        <p class="error" role="alert">{error || targetError}</p>
      {/if}
    </div>

    <footer>
      <button type="button" class="outline" disabled={busy} on:click={cancel}>Cancel</button>
      <button type="submit" class:danger={deleting} class="primary"
        disabled={busy || (transferring && (!targetGroupId || targetLoading || !!targetError))}>
        {busy ? 'Saving...' : deleting ? 'Delete' : labels[action]}
      </button>
    </footer>
  </form>
</dialog>

<style>
  dialog { width: min(460px, calc(100% - 32px)); padding: 0; border: 1px solid #344152; border-radius: 12px; background: #111820; color: #e2e8f0; box-shadow: 0 20px 70px #0009; }
  dialog::backdrop { background: #0009; backdrop-filter: blur(2px); }
  header, footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 16px 20px; }
  header { border-bottom: 1px solid #293442; }
  footer { justify-content: flex-end; border-top: 1px solid #293442; }
  h2 { font-size: 19px; margin: 0; }
  .body { display: flex; flex-direction: column; gap: 12px; padding: 20px; }
  p { margin: 0; line-height: 1.5; font-size: 14px; }
  label { font-size: 13px; color: #94a3b8; }
  input, select { box-sizing: border-box; width: 100%; padding: 11px 12px; border: 1px solid #344152; border-radius: 6px; background: #0d131b; color: #e2e8f0; font: inherit; }
  button { padding: 9px 14px; border-radius: 6px; border: 1px solid transparent; cursor: pointer; font: inherit; }
  button:disabled { opacity: .4; cursor: default; }
  .close { background: transparent; color: #94a3b8; padding: 4px; }
  .outline { background: transparent; border-color: #344152; color: #e2e8f0; }
  .primary { background: #0bcae5; color: #05212c; font-weight: 600; }
  .primary.danger { background: #a43e4b; color: white; }
  .muted { color: #94a3b8; }
  .error { color: #f4a5ad; background: #392629; padding: 10px; border-radius: 6px; }
</style>