<script>
  import { createEventDispatcher } from 'svelte';

  export let slide = {};
  export let assets = [];
  export let requestId = null;

  const dispatch = createEventDispatcher();

  function importAsset(asset) {
    console.log("1. IMPORT BUTTON CLICKED:", { requestId, asset });
    dispatch('select', { requestId, asset });
    console.log("2. SELECT EVENT DISPATCHED:", { requestId, asset });
  }

  function close() {
    console.log("ESCAPE: Closing AssetAssignment");
    dispatch('close');
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') close();
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="asset-assignment">
  <header>
    <div>
      <h2>Select Media</h2>
      <p>Slide: {slide?.type ?? 'Unknown'} · {assets.length} assets</p>
    </div>
    <button class="close-button" on:click={close}>Escape ✕</button>
  </header>

  <section class="library">
    <h3>Available Assets ({assets.length})</h3>
    {#if assets.length}
      <div class="asset-grid">
        {#each assets as asset (asset.slug)}
          <div class="asset-card">
            {#if asset.url}
              <img src={asset.url} alt={asset.slug}/>
            {:else}
              <div class="preview">{asset.slug}</div>
            {/if}
            <span class="asset-name">{asset.slug}</span>
            <button type="button" class="import-button" on:click={() => importAsset(asset)}>Import</button>
          </div>
        {/each}
      </div>
    {:else}
      <p class="empty">No assets available.</p>
    {/if}
  </section>
</div>

<style>
  .asset-assignment{height:100%;display:flex;flex-direction:column;gap:18px;padding:20px;box-sizing:border-box;color:var(--theme-text)}
  header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--theme-border);padding-bottom:14px}
  h2,h3,p{margin:0}
  h2{font-size:20px}
  h3{font-size:15px;margin-bottom:12px}
  header p{font-size:12px;opacity:.65;margin-top:4px}
  .library{flex:1;min-height:0;overflow:auto}
  .asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}
  .asset-card{min-width:0;overflow:hidden;border:1px solid var(--theme-border);border-radius:5px;background:var(--theme-panel);display:flex;flex-direction:column}
  .asset-card img{width:100%;height:115px;object-fit:contain;display:block}
  .asset-name{display:block;padding:8px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .preview{height:115px;display:flex;align-items:center;justify-content:center;padding:8px;overflow-wrap:anywhere;font-size:12px;opacity:.7}
  button{padding:7px 11px;border:1px solid var(--theme-border);border-radius:4px;background:var(--theme-panel);color:var(--theme-text);cursor:pointer}
  .import-button{margin:0 8px 8px;background:#2563eb;color:white;border-color:#2563eb}
  .empty{font-size:13px;opacity:.6;padding:15px 0}
</style>