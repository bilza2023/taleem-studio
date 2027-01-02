<script>
  import { createEventDispatcher } from 'svelte';
  import { Plus, Pencil, Copy, ArrowRightLeft, Trash2, ArrowUp, ArrowDown } from 'lucide-svelte';

  export let group = null;
  export let permissions = [];
  export let busy = false;

  const dispatch = createEventDispatcher();

  $: decks = group?.decks ?? [];
  $: canManage = ['updateDeck', 'copyDeck', 'moveDeck', 'reorderDecks', 'deleteDeck']
    .some(name => permissions.includes(name));

  function action(name, deck = null) {
    dispatch('action', { action: name, group, deck });
  }

  function reorder(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= decks.length) return;

    const deckSlugs = decks.map(d => d.slug);
    [deckSlugs[index], deckSlugs[target]] = [deckSlugs[target], deckSlugs[index]];

    dispatch('action', { action: 'reorderDecks', group, deckSlugs });
  }
</script>

<section class="panel">
  <header>
    <div>
      <h2>{group?.title ?? 'Decks'}</h2>
      {#if group}<small>{decks.length} decks</small>{/if}
    </div>

    {#if group && permissions.includes('createDeck')}
      <button class="primary" disabled={busy} on:click={() => action('createDeck')}>
        <Plus size={17}/> Add Deck
      </button>
    {/if}
  </header>

  {#if !group}
    <p class="empty">Select a chapter to view its decks.</p>
  {:else if !decks.length}
    <p class="empty">No decks in this chapter yet.</p>
  {:else}
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th class="number">#</th>
            <th>Deck</th>
            {#if canManage}<th class="right">Actions</th>{/if}
          </tr>
        </thead>

        <tbody>
          {#each decks as deck, index (deck.slug)}
            <tr>
              <td class="number">{index + 1}</td>
              <td>
                <strong>{deck.title}</strong>
                <small>{deck.slug}</small>
              </td>

              {#if canManage}
                <td>
                  <div class="actions">
                    {#if permissions.includes('reorderDecks')}
                      <button title="Move up" aria-label="Move deck up" disabled={busy || index === 0} on:click={() => reorder(index, -1)}>
                        <ArrowUp size={16}/>
                      </button>
                      <button title="Move down" aria-label="Move deck down" disabled={busy || index === decks.length - 1} on:click={() => reorder(index, 1)}>
                        <ArrowDown size={16}/>
                      </button>
                    {/if}

                    {#if permissions.includes('updateDeck')}
                      <button title="Rename" aria-label="Rename deck" disabled={busy} on:click={() => action('updateDeck', deck)}>
                        <Pencil size={16}/>
                      </button>
                    {/if}

                    {#if permissions.includes('copyDeck')}
                      <button title="Copy" aria-label="Copy deck" disabled={busy} on:click={() => action('copyDeck', deck)}>
                        <Copy size={16}/>
                      </button>
                    {/if}

                    {#if permissions.includes('moveDeck')}
                      <button title="Move" aria-label="Move deck" disabled={busy} on:click={() => action('moveDeck', deck)}>
                        <ArrowRightLeft size={16}/>
                      </button>
                    {/if}

                    {#if permissions.includes('deleteDeck')}
                      <button class="danger" title="Delete" aria-label="Delete deck" disabled={busy} on:click={() => action('deleteDeck', deck)}>
                        <Trash2 size={16}/>
                      </button>
                    {/if}
                  </div>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>

<style>
  .panel { background: #111820; border: 1px solid #293442; border-radius: 8px; min-width: 0; overflow: hidden; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 16px; border-bottom: 1px solid #293442; }
  h2 { font-size: 18px; margin: 0; }
  small { display: block; color: #94a3b8; margin-top: 5px; font-size: 12px; }
  .table-container { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { padding: 12px; background: #192631; text-align: left; color: #cbd5e1; }
  td { padding: 12px; border-bottom: 1px solid #293442; color: #e2e8f0; }
  tr:hover td { background: #16222d; }
  .number { width: 42px; text-align: center; color: #94a3b8; }
  .right { text-align: right; }
  .actions { display: flex; justify-content: flex-end; gap: 5px; }
  button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: #cbd5e1; cursor: pointer; font: inherit; }
  button:hover:not(:disabled) { background: #293f51; color: white; }
  button:disabled { opacity: .35; cursor: default; }
  button.primary { background: #0bcae5; color: #05212c; padding: 9px 14px; font-weight: 600; }
  button.danger { color: #f4a5ad; }
  .empty { padding: 40px 20px; color: #94a3b8; text-align: center; font-size: 14px; }
</style>