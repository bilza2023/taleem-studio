
<script>
  import { getBaseFont } from '../utils/layout.js';

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: title = slide?.data?.find(x => x.name === 'title');
  $: image = slide?.data?.find(x => x.name === 'image');
  $: baseFont = getBaseFont(width, height);
  $: layout = slide?.layout === 'text-bottom' ? 'text-bottom' : 'text-top';

  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section
  class="slide"
  style={`
    --base-font:${baseFont}px;
    --text:${theme.text ?? '#e5e5e5'};
    --panel:${theme.panel ?? '#202938'};
    --border:${theme.border ?? '#35445b'};
    --accent:${theme.accent ?? '#60a5fa'};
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

  <div class="panel" class:reverse={layout === 'text-bottom'}>
    {#if title}
      <h1 class:visible={currentTime >= 1}>
        {title.content}
      </h1>
    {/if}

    {#if image}
      <div class="image-container">
        {#if image.content}
          <img src={image.content} alt={title?.content || 'Slide image'}/>
        {/if}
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
    padding:calc(var(--base-font)*1.2);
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
    width:min(90%,1100px);
    height:100%;
    min-height:0;
    display:flex;
    flex-direction:column;
    justify-content:center;
    align-items:center;
    gap:calc(var(--base-font)*.8);
    box-sizing:border-box;
  }

  .panel.reverse {
    flex-direction:column-reverse;
  }

  h1 {
    flex:0 0 auto;
    width:100%;
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*1.6);
    line-height:1.2;
    opacity:0;
    transition:opacity .2s;
  }

  h1.visible {
    opacity:1;
  }

  .image-container {
    flex:1 1 0;
    min-height:0;
    width:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:calc(var(--base-font)*.5);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
  }

  img {
    display:block;
    max-width:100%;
    max-height:100%;
    width:100%;
    height:100%;
    object-fit:contain;
    border-radius:calc(var(--base-font)*.25);
  }

  @media(max-width:700px) {
    h1 {
      font-size:calc(var(--base-font)*1.8);
    }
  }
</style>
