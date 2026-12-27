
<script>
  import { getBaseFont } from '../utils/layout.js';

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: image = slide?.data?.find(x => x.name === 'image');
  $: bullets = slide?.data?.filter(x => x.name === 'bullet') ?? [];
  $: baseFont = getBaseFont(width, height);
  $: layout = slide?.layout === 'image-right' ? 'image-right' : 'image-left';
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`
  --base-font:${baseFont}px;
  --text:${theme.text ?? '#e5e5e5'};
  --panel:${theme.panel ?? '#202938'};
  --border:${theme.border ?? '#35445b'};
  --accent:${theme.accent ?? '#60a5fa'};
  --background-color:${backgroundColor};
`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`
      background-image:url("${backgroundImageUrl}");
      opacity:${backgroundOpacity};
    `}></div>
  {/if}

  <div class="panel" class:image-right={layout === 'image-right'}>
    {#if image}
      <div class="image-container">
        {#if image.content}
          <img src={image.content} alt="Slide image"/>
        {/if}
      </div>
    {/if}

    <div class="content">
      <div class="bullets">
        {#each bullets as bullet, i}
          <div class="bullet" class:visible={currentTime >= i + 1}>
            {bullet.content}
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
  .background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
  .panel{position:relative;z-index:1;width:min(95%,1200px);height:100%;min-height:0;display:flex;align-items:stretch;gap:calc(var(--base-font)*1);box-sizing:border-box}
  .panel.image-right{flex-direction:row-reverse}
  .image-container{flex:1 1 0;min-width:0;min-height:0;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*.5);background:var(--panel);border:2px solid var(--border);border-radius:calc(var(--base-font)*.45);box-sizing:border-box}
  img{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;border-radius:calc(var(--base-font)*.25)}
  .content{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--base-font)*.7)}
  .bullets{flex:1;min-height:0;display:grid;grid-auto-rows:1fr;gap:calc(var(--base-font)*.5)}
  .bullet{min-height:0;display:flex;align-items:center;padding:calc(var(--base-font)*.5) calc(var(--base-font)*.8);background:var(--panel);border:2px solid var(--border);border-radius:calc(var(--base-font)*.45);font-size:calc(var(--base-font)*1.25);line-height:1.3;box-sizing:border-box;opacity:.15}
  .bullet.visible{opacity:1;border-color:var(--accent)}
  @media(max-width:700px){
    .panel{flex-direction:column;gap:calc(var(--base-font)*.6)}
    .panel.image-right{flex-direction:column-reverse}
    .image-container{flex:1 1 0;width:100%}
    .content{flex:1 1 0}
    .bullet{font-size:calc(var(--base-font)*1.5)}
  }
</style>
