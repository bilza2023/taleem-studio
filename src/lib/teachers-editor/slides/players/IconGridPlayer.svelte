
<script>
  import { getBaseFont } from '../utils/layout.js';
  import { ContentTypes } from 'taleem-core';

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme;
  export let background = {};
  export let backgroundImageUrl = '';
  export let displayMode = 'normal';

  const ITEM_DELAY = 1;

  $: items = slide?.data?.filter(x => x.name === ContentTypes.ITEM) ?? [];
  $: columns = slide?.columns ?? 2;
  $: baseFont = getBaseFont(width, height, displayMode);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`--base-font:${baseFont}px;--text:${theme?.text};--panel:${theme?.panel};--border:${theme?.border};--accent:${theme?.accent};--background-color:${backgroundColor};`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`background-image:url("${backgroundImageUrl}");opacity:${backgroundOpacity};`}></div>
  {/if}

  <div class="panel">
    <div class="grid" style={`--columns:${columns}`}>
      {#each items as item, i (i)}
        <div class="icon-item" class:visible={currentTime >= i * ITEM_DELAY}>
          <div class="icon">{item.content?.icon ?? ''}</div>
          {#if item.content?.text}
            <div class="label">{item.content.text}</div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(95%,1100px);height:100%;display:flex;flex-direction:column;box-sizing:border-box}
.grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));grid-auto-rows:1fr;gap:calc(var(--base-font)*.7)}
.icon-item{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--base-font)*.5);padding:calc(var(--base-font)*.7);background:var(--panel);border:2px solid var(--border);border-radius:calc(var(--base-font)*.45);box-sizing:border-box;text-align:center;opacity:.12;transition:opacity .25s ease,border-color .25s ease}
.icon-item.visible{opacity:1;border-color:var(--accent)}
.icon{font-size:calc(var(--base-font)*3);line-height:1.2}
.label{font-size:calc(var(--base-font)*1.1);line-height:1.3;font-weight:600}
@media(max-width:700px){.icon{font-size:calc(var(--base-font)*3.5)}.label{font-size:calc(var(--base-font)*1.3)}}
</style>
