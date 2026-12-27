
<script>
  import { getBaseFont } from '../utils/layout.js';
import { ContentTypes, LayoutType  } from 'taleem-core';
  export let slide;
  export let width = 0;
  export let height = 0;
  export let theme;
  export let background = {};
  export let backgroundImageUrl = '';
  export let displayMode = 'normal';

  $: image = slide?.data?.find(x => x.name === ContentTypes.IMAGE);
  $: baseFont = getBaseFont(width, height, displayMode);
  $: imageLayout = image?.layout ?? LayoutType.CONTAIN;
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section
  class="slide"
  style={`
    --base-font:${baseFont}px;
    --panel:${theme.panel};
    --border:${theme.border};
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

  {#if image?.content}
    <div class="image-box">
      <img
        src={image.content}
        alt=""
        class:cover={imageLayout === LayoutType.COVER}
        class:contain={imageLayout === LayoutType.CONTAIN}
      />
    </div>
  {/if}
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

  .image-box {
    position:relative;
    z-index:1;
    width:90%;
    height:90%;
    padding:calc(var(--base-font)*.5);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
  }

  img {
    width:100%;
    height:100%;
    display:block;
  }

  img.contain { object-fit:contain; }
  img.cover { object-fit:cover; }
</style>
