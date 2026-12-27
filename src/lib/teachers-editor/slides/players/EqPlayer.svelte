
<script>
  import { getBaseFont } from '../utils/layout.js';

  export let slide = {};
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: lines = Array.isArray(slide?.data) ? slide.data : [];
  $: currentIndex = Math.min(lines.length - 1, Math.floor(Math.max(0, currentTime)));
  $: visibleLines = lines.slice(Math.max(0, currentIndex));
  $: currentLine = lines[currentIndex];
  $: sideItems = currentLine?.spItems ?? [];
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

  <div class="eq-layout">
    <div class="equations">
      {#each visibleLines as line, i (currentIndex + i)}
        <div class="equation-line" class:active={i === 0}>
          {#if line.name === 'heading'}
            <h2>{line.content}</h2>
          {:else if line.name === 'text'}
            <p>{line.content}</p>
          {:else}
            <div class="math">{line.content}</div>
          {/if}
        </div>
      {/each}
    </div>

    <aside class="side-panel">
      {#each sideItems as item, i (i)}
        <div class="side-item">
          {#if item.name === 'image'}
            {#if item.content}
              <img src={item.content} alt="Equation illustration"/>
            {/if}
          {:else if item.name === 'math'}
            <div class="side-math">{item.content}</div>
          {:else}
            <div class="side-text">{item.content}</div>
          {/if}
        </div>
      {/each}
    </aside>
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;box-sizing:border-box;padding:calc(var(--base-font)*.7);color:var(--text);background:var(--background);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.eq-layout{position:relative;z-index:1;width:100%;height:100%;min-width:0;min-height:0;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,3fr);gap:calc(var(--base-font)*.6)}
.equations{min-width:0;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:flex-start;gap:calc(var(--base-font)*.45);padding:calc(var(--base-font)*.5)}
.equation-line{flex:0 0 auto;padding:calc(var(--base-font)*.65);border:2px solid var(--border);border-radius:calc(var(--base-font)*.35);background:var(--panel);opacity:.65}
.equation-line.active{border-color:var(--accent);opacity:1}
h2{margin:0;font-size:calc(var(--base-font)*1.35);line-height:1.3;text-align:center}
p{margin:0;font-size:calc(var(--base-font)*1.05);line-height:1.5}
.math{font-family:serif;font-size:calc(var(--base-font)*1.3);line-height:1.5;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}
.side-panel{min-width:0;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--base-font)*.7);padding:calc(var(--base-font)*.7);background:var(--panel);border:1px solid var(--border);border-radius:calc(var(--base-font)*.4)}
.side-item{min-width:0;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*.4);border-bottom:1px solid var(--border)}
.side-item:last-child{border-bottom:0}
.side-item img{display:block;width:100%;max-height:35vh;object-fit:contain;border-radius:calc(var(--base-font)*.25)}
.side-text{width:100%;font-size:calc(var(--base-font)*1.05);line-height:1.5;text-align:center;overflow-wrap:anywhere}
.side-math{width:100%;font-family:serif;font-size:calc(var(--base-font)*1.25);line-height:1.5;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:700px){.eq-layout{grid-template-columns:minmax(0,6fr) minmax(0,4fr);gap:5px}.equations,.side-panel{padding:5px}.equation-line{padding:6px}.math{font-size:calc(var(--base-font)*1.1)}.side-text{font-size:calc(var(--base-font)*.95)}}
</style>
