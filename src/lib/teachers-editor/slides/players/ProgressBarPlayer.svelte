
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

  const REVEAL_DELAY = 1;

  $: progress = slide?.data?.find(x => x.name === ContentTypes.PROGRESS);
  $: bar = progress?.content;
  $: showLabel = currentTime >= 0;
  $: showTrack = currentTime >= REVEAL_DELAY;
  $: showPercent = currentTime >= REVEAL_DELAY * 2;
  $: value = Math.max(0, Math.min(100, Number(bar?.value) || 0));

  $: baseFont = getBaseFont(width, height, displayMode);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`--base-font:${baseFont}px;--text:${theme?.text};--panel:${theme?.panel};--border:${theme?.border};--accent:${theme?.accent};--background-color:${backgroundColor};`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`background-image:url("${backgroundImageUrl}");opacity:${backgroundOpacity};`}></div>
  {/if}

  <div class="panel">
    {#if bar}
      <h1 class:visible={showLabel}>{bar.label}</h1>

      <div class="track" class:visible={showTrack}>
        <div class="fill" style={`--progress:${value}%`}></div>
      </div>

      <div class="percent" class:visible={showPercent}>{value}%</div>
    {/if}
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(92%,1200px);display:flex;flex-direction:column;justify-content:center;box-sizing:border-box}
h1{margin:0 0 calc(var(--base-font)*1);text-align:center;font-size:calc(var(--base-font)*2);line-height:1.2;color:var(--text);opacity:.12;transition:opacity .25s ease}
h1.visible{opacity:1}
.track{width:100%;height:calc(var(--base-font)*1.2);flex:0 0 auto;overflow:hidden;background:var(--panel);border:2px solid var(--border);border-radius:999px;box-sizing:border-box;opacity:.12;transition:opacity .25s ease}
.track.visible{opacity:1}
.fill{width:var(--progress);height:100%;background:var(--player-primary,var(--accent));border-radius:inherit}
.percent{margin-top:calc(var(--base-font)*1);text-align:center;font-size:calc(var(--base-font)*2);font-weight:600;color:var(--text);opacity:.12;transition:opacity .25s ease}
.percent.visible{opacity:1}
@media(max-width:700px){h1,.percent{font-size:calc(var(--base-font)*2.5)}}
</style>
