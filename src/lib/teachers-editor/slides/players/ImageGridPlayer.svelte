<script>
  import { getBaseFont } from '../utils/layout.js';

  export let slide = {};
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: items = (slide.data ?? []).filter(x => x.name === 'item' && x.content?.image);
  $: columns = Math.min(4, Math.max(1, Number(slide.columns) || 2));
  $: baseFont = getBaseFont(width, height);
  $: visibleCount = Math.min(items.length, Math.floor(Math.max(0, currentTime)) + 1);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`
  --base-font:${baseFont}px;
  --text:${theme.text};
  --panel:${theme.panel};
  --border:${theme.border};
  --accent:${theme.accent};
  --background:${backgroundColor};
`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`
      background-image:url("${backgroundImageUrl}");
      opacity:${backgroundOpacity};
    `}></div>
  {/if}
  <div class="panel">
    <div class="grid" style={`--columns:${columns}`}>
      {#each items as item, i (i)}
        {#if i < visibleCount}
          <div class="image-item">
            <div class="image-container">
              <img src={item.content.image} alt={item.content.caption || 'Gallery image'}/>
            </div>
            {#if item.content.caption}
              <div class="caption">{item.content.caption}</div>
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(95%,1100px);height:100%;min-height:0;display:flex;flex-direction:column;box-sizing:border-box}
.grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:calc(var(--base-font)*.7)}
.image-item{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--base-font)*.5);padding:calc(var(--base-font)*.6);background:var(--panel);border:2px solid var(--accent);border-radius:calc(var(--base-font)*.45);box-sizing:border-box;text-align:center}
.image-container{flex:1;min-height:0;width:100%;display:flex;justify-content:center;align-items:center;overflow:hidden}
img{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border-radius:calc(var(--base-font)*.25)}
.caption{flex:0 0 auto;font-size:calc(var(--base-font)*1.1);line-height:1.3;font-weight:600}
@media(max-width:700px){.grid{grid-template-columns:repeat(min(var(--columns),2),minmax(0,1fr))}.caption{font-size:calc(var(--base-font)*1.3)}}
</style>