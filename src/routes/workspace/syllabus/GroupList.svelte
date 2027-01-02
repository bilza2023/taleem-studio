<script>
  import { createEventDispatcher } from 'svelte';
  import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-svelte';

  export let groups = [];
  export let selectedGroupId = null;
  export let permissions = [];
  export let busy = false;

  const dispatch = createEventDispatcher();

  function action(name, group = null) {
    dispatch('action', { action: name, group });
  }

  function reorder(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= groups.length) return;

    const groupIds = groups.map(g => g.id);
    [groupIds[index], groupIds[target]] = [groupIds[target], groupIds[index]];

    dispatch('action', { action: 'reorderGroups', groupIds });
  }
</script>

<section class="panel">
  <header>
    <h2>Chapters</h2>

    {#if permissions.includes('createGroup')}
      <button class="primary" disabled={busy} on:click={() => action('createGroup')}>
        <Plus size={16}/> Add
      </button>
    {/if}
  </header>

  <div class="groups">
    {#each groups as group, index (group.id)}
      <div class="group" class:selected={group.id === selectedGroupId}>
        <button class="group-title" on:click={() => dispatch('select', group.id)}>
          <strong>{group.title}</strong>
          <small>{group.decks?.length ?? 0} decks</small>
        </button>

        {#if group.id === selectedGroupId}
          <div class="actions">
            {#if permissions.includes('reorderGroups')}
              <button title="Move up" aria-label="Move chapter up" disabled={busy || index === 0} on:click={() => reorder(index, -1)}>
                <ArrowUp size={16}/>
              </button>
              <button title="Move down" aria-label="Move chapter down" disabled={busy || index === groups.length - 1} on:click={() => reorder(index, 1)}>
                <ArrowDown size={16}/>
              </button>
            {/if}

            <span class="spacer"></span>

            {#if permissions.includes('updateGroup')}
              <button title="Rename" aria-label="Rename chapter" disabled={busy} on:click={() => action('updateGroup', group)}>
                <Pencil size={16}/>
              </button>
            {/if}

            {#if permissions.includes('deleteGroup')}
              <button class="danger" title="Delete" aria-label="Delete chapter" disabled={busy} on:click={() => action('deleteGroup', group)}>
                <Trash2 size={16}/>
              </button>
            {/if}
          </div>
        {/if}
      </div>
    {:else}
      <p class="empty">No chapters yet.</p>
    {/each}
  </div>
</section>

<style>
  .panel { background: #111820; border: 1px solid #293442; border-radius: 8px; min-width: 0; overflow: hidden; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid #293442; }
  h2 { font-size: 17px; margin: 0; }
  .groups { display: flex; flex-direction: column; gap: 8px; padding: 10px; }
  .group { border: 1px solid #293442; border-radius: 6px; background: #151e28; }
  .group.selected { background: #19374b; border-color: #35627b; }
  .group-title { width: 100%; text-align: left; padding: 12px; background: transparent; border: none; color: #e2e8f0; cursor: pointer; }
  .group-title strong { display: block; font-size: 14px; }
  small { display: block; color: #94a3b8; margin-top: 5px; }
  .actions { display: flex; gap: 5px; padding: 0 10px 10px; }
  .spacer { flex: 1; }
  button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: #cbd5e1; cursor: pointer; font: inherit; }
  .group-title { display: block; }
  .actions button:hover:not(:disabled) { background: #293f51; color: white; }
  button:disabled { opacity: .35; cursor: default; }
  button.primary { background: #0bcae5; color: #05212c; padding: 7px 10px; font-weight: 600; }
  button.danger { color: #f4a5ad; }
  .empty { padding: 16px; color: #94a3b8; font-size: 14px; text-align: center; }
</style>