
<script>
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();
  export let label = 'Select Image';
  export let src = '';

  let imageFailed = false;
  let previousSrc = '';

  $: if (src !== previousSrc) {
    previousSrc = src;
    imageFailed = false;
  }
</script>

<button type="button" class:has-image={!!src && !imageFailed} class="import-media" title={src && !imageFailed ? 'Replace image' : label} on:click={() => dispatch('request')}>
  {#if src && !imageFailed}
    <img src={src} alt="Selected image" on:error={() => imageFailed = true}/>
    <span class="replace-label">↻ Replace image</span>
  {:else}
    <div class="empty">
      <span class="image-icon">▧</span>
      <span>{imageFailed ? 'Image not found — Select replacement' : label}</span>
    </div>
  {/if}
</button>

<style>
  .import-media{position:relative;width:180px;height:110px;padding:0;overflow:hidden;border:1px solid #50627d;border-radius:7px;background:#111a29;color:#93c5fd;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center}
  .import-media:hover{border-color:#60a5fa;background:#192537}
  .import-media img{width:100%;height:100%;object-fit:contain;display:block}
  .empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;width:100%;height:100%;padding:8px;box-sizing:border-box;text-align:center}
  .image-icon{font-size:30px;color:#8192aa}
  .replace-label{position:absolute;inset:auto 0 0;background:#0b1220d9;color:#bfdbfe;padding:7px;font-size:11px;opacity:0;transition:opacity .15s}
  .has-image:hover .replace-label{opacity:1}
</style>
