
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

  $: title = slide.data.find(x => x.name === ContentTypes.TITLE);
  $: text = slide.data.find(x => x.name === ContentTypes.TEXT);

  $: baseFont = getBaseFont(width, height, displayMode);

  // Editor preview timing: independent of deck showAt values.
  $: showTitle = currentTime >= 0;
  $: showText = currentTime >= 1;

  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section
  class="slide"
  style={`
    --base-font:${baseFont}px;
    --text:${theme.text};
    --accent:${theme.accent};
    --background-color:${backgroundColor};
  `}
>
  {#if backgroundImageUrl}
    <div
      class="background-image"
      style={`
        background-image:url("${backgroundImageUrl}");
        opacity:${backgroundOpacity};
      `}
    ></div>
  {/if}

  <div class="panel">
    {#if title}
      <h1 class:visible={showTitle}>
        {title.content}
      </h1>
    {/if}

    {#if text}
      <div class="body-text" class:visible={showText}>
        {text.content}
      </div>
    {/if}
  </div>
</section>

<style>
  .slide {
    position:relative;
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:var(--base-font);
    box-sizing:border-box;
    color:var(--text);
    background:var(--background-color);
    overflow:hidden;
  }

  .background-image {
    position:absolute;
    inset:0;
    background-size:cover;
    background-position:center;
    background-repeat:no-repeat;
    pointer-events:none;
  }

  .panel {
    position:relative;
    z-index:1;
    width:min(90%,1000px);
    display:flex;
    flex-direction:column;
    gap:calc(var(--base-font)*1.5);
    padding:calc(var(--base-font)*2);
    background:rgba(15,23,42,0.48);
    border:1.5px solid rgba(96,165,250,0.65);
    border-radius:calc(var(--base-font)*.45);
    box-shadow:0 8px 32px rgba(0,0,0,.18);
    backdrop-filter:blur(3px);
    box-sizing:border-box;
  }

  h1 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*2.2);
    line-height:1.25;
    font-weight:700;
    opacity:.15;
    transition:opacity .25s ease;
  }

  .body-text {
    text-align:center;
    font-size:calc(var(--base-font)*1.2);
    line-height:1.6;
    opacity:.15;
    transition:opacity .25s ease;
    white-space:pre-wrap;
  }

  h1.visible,
  .body-text.visible {
    opacity:1;
  }
</style>
