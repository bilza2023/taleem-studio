
<script>
  import { getBaseFont } from '../utils/layout.js';

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: items = slide?.data ?? [];
  $: activeIndex = Math.min(Math.floor(currentTime), items.length - 1);
  $: currentItem = items[Math.max(0, activeIndex)];
  $: baseFont = getBaseFont(width, height);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`
  --base-font:${baseFont}px;
  --text:${theme.text ?? '#e5e5e5'};
  --panel:${theme.panel ?? '#202938'};
  --border:${theme.border ?? '#35445b'};
  --accent:${theme.accent ?? '#60a5fa'};
  --background:${backgroundColor};
`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`
      background-image:url("${backgroundImageUrl}");
      opacity:${backgroundOpacity};
    `}></div>
  {/if}

  <div class="panel">
    {#if currentItem}
      {#if currentItem.name === 'title'}
        <h1>{currentItem.content}</h1>
      {:else if currentItem.name === 'heading'}
        <h2>{currentItem.content}</h2>
      {:else if currentItem.name === 'para'}
        <p>{currentItem.content}</p>
      {:else if currentItem.name === 'image'}
        <div class="image-container">
          <img src={currentItem.content} alt="Lesson illustration"/>
        </div>
      {:else if currentItem.name === 'icon'}
        <div class="icon-content">
          <div class="visual-icon">{currentItem.content?.icon}</div>
          <p class="icon-caption">{currentItem.content?.caption}</p>
        </div>
      {/if}
    {/if}
  </div>
</section>

<style>
  .slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font));box-sizing:border-box;color:var(--text);background:var(--background);overflow:hidden}
  .background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
  .panel{position:relative;z-index:1;width:min(90%,1100px);min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--base-font));padding:calc(var(--base-font)*1.5);background:var(--panel);border:2px solid var(--border);border-radius:calc(var(--base-font)*.45);box-sizing:border-box}
  h1{margin:0;width:100%;text-align:center;font-size:calc(var(--base-font)*1.8);line-height:1.2}
  h2{margin:0;width:100%;text-align:center;font-size:calc(var(--base-font)*1.5);line-height:1.3}
  p{margin:0;width:100%;font-size:calc(var(--base-font)*1);line-height:1.5;text-align:justify}
  .image-container{width:100%;min-height:0;display:flex;justify-content:center;align-items:center}
  img{display:block;max-width:100%;max-height:65vh;width:auto;height:auto;object-fit:contain;border-radius:calc(var(--base-font)*.25)}
  .icon-content{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--base-font)*.7);text-align:center}
  .visual-icon{font-size:calc(var(--base-font)*5);line-height:1.2}
  .icon-caption{text-align:center;font-size:calc(var(--base-font)*1.2)}
  @media(max-width:700px){h1{font-size:calc(var(--base-font)*1.8)}h2{font-size:calc(var(--base-font)*1.6)}p{font-size:calc(var(--base-font)*1.85)}.visual-icon{font-size:calc(var(--base-font)*4)}}
</style>
