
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

  const BULLET_DELAY = 1;

  $: heading = slide.data.find(x => x.name === ContentTypes.HEADING);
  $: bullets = slide.data.filter(x => x.name === ContentTypes.BULLET);

  $: baseFont = getBaseFont(width, height, displayMode);
  $: showHeading = currentTime >= 0;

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
    {#if heading}
      <h1 class:visible={showHeading}>
        {heading.content}
      </h1>
    {/if}

    <ul>
      {#each bullets as bullet, i}
        <li class:visible={currentTime >= ((i + 1) * BULLET_DELAY)}>
          <span class="bullet-marker"></span>
          <span>{bullet.content}</span>
        </li>
      {/each}
    </ul>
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
    background:rgba(15,23,42,.48);
    border:1.5px solid rgba(96,165,250,.65);
    border-radius:calc(var(--base-font)*.45);
    box-shadow:0 8px 32px rgba(0,0,0,.18);
    backdrop-filter:blur(3px);
    box-sizing:border-box;
  }

  h1 {
    margin:0;
    text-align:center;
    color:var(--text);
    font-size:calc(var(--base-font)*2);
    line-height:1.3;
    font-weight:700;
    opacity:.15;
    transition:opacity .25s ease;
  }

  h1.visible { opacity:1; }

  ul {
    display:flex;
    flex-direction:column;
    gap:calc(var(--base-font)*.9);
    list-style:none;
    padding:0;
    margin:0;
  }

  li {
    display:flex;
    align-items:flex-start;
    gap:calc(var(--base-font)*.8);
    font-size:calc(var(--base-font)*1.25);
    line-height:1.5;
    opacity:.12;
    transition:opacity .25s ease;
  }

  li.visible { opacity:1; }

  .bullet-marker {
    flex:0 0 calc(var(--base-font)*.55);
    width:calc(var(--base-font)*.55);
    height:calc(var(--base-font)*.55);
    margin-top:calc(var(--base-font)*.48);
    border-radius:50%;
    background:var(--accent);
  }
</style>
