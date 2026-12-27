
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

  const COLUMN_DELAY = 1;

  $: left = slide.data.find(x => x.name === ContentTypes.LEFT);
  $: right = slide.data.find(x => x.name === ContentTypes.RIGHT);

  $: showLeft = currentTime >= 0;
  $: showRight = currentTime >= COLUMN_DELAY;

  $: baseFont = getBaseFont(width, height, displayMode);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`--base-font:${baseFont}px;--text:${theme.text};--accent:${theme.accent};--border:${theme.border};--background-color:${backgroundColor};`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`background-image:url("${backgroundImageUrl}");opacity:${backgroundOpacity};`}></div>
  {/if}

  <div class="panel">
    <div class="columns">
      {#if left}
        <div class="column" class:visible={showLeft}>
          {left.content}
        </div>
      {/if}

      {#if right}
        <div class="column" class:visible={showRight}>
          {right.content}
        </div>
      {/if}
    </div>
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:var(--base-font);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(92%,1200px);padding:calc(var(--base-font)*1.5);background:rgba(15,23,42,.48);border:1.5px solid rgba(96,165,250,.65);border-radius:calc(var(--base-font)*.45);box-shadow:0 8px 32px rgba(0,0,0,.18);backdrop-filter:blur(3px);box-sizing:border-box}
.columns{display:flex;align-items:stretch;gap:calc(var(--base-font)*1.2)}
.column{flex:1;min-width:0;padding:var(--base-font);background:rgba(15,23,42,.35);border:1px solid var(--border);border-radius:calc(var(--base-font)*.35);font-size:calc(var(--base-font)*1.3);line-height:1.5;white-space:pre-wrap;opacity:.12;transition:opacity .25s ease}
.column.visible{opacity:1}
@media(max-width:700px){.columns{flex-direction:column}.column{font-size:calc(var(--base-font)*1.4)}}
</style>
