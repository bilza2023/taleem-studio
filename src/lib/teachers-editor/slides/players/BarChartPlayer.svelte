
<script>
  import { getBaseFont } from "../utils/layout.js";

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  $: chart = slide?.data?.find(x => x.name === "chart");
  $: bars = Array.isArray(chart?.content) ? chart.content : [];
  $: maxValue = Math.max(0, ...bars.map(x => Number(x.value) || 0));
  $: visible = currentTime >= (chart?.showAt ?? 0);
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
  --background-color:${backgroundColor};
`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`
      background-image:url("${backgroundImageUrl}");
      opacity:${backgroundOpacity};
    `}></div>
  {/if}

  <div class="panel">
    <div class="chart">
      {#each bars as bar, i (i)}
        <div class="group">
          <div class="value">{bar.value}</div>
          <div class="barArea">
            <div
              class="bar"
              class:visible
              style={`--bar-scale:${maxValue > 0 ? Math.max(0, Number(bar.value) || 0) / maxValue : 0}`}
            ></div>
          </div>
          <div class="label">{bar.label}</div>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(92%,1200px);height:100%;display:flex;flex-direction:column;box-sizing:border-box}
.chart{flex:1;min-height:0;width:100%;display:flex;align-items:stretch;justify-content:space-around;gap:calc(var(--base-font)*.8)}
.group{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center}
.value{flex:0 0 auto;font-size:calc(var(--base-font)*1.2);line-height:1.2;color:var(--text);margin-bottom:calc(var(--base-font)*.4)}
.barArea{flex:1;min-height:0;width:min(70%,120px);display:flex;align-items:stretch;justify-content:center;overflow:hidden}
.bar{width:100%;height:100%;flex:0 0 100%;background:var(--player-primary,var(--accent));border-radius:calc(var(--base-font)*.25) calc(var(--base-font)*.25) 0 0;transform:scaleY(var(--bar-scale));transform-origin:bottom;opacity:.15;transition:opacity .5s ease}
.bar.visible{opacity:1}
.label{flex:0 0 auto;width:100%;margin-top:calc(var(--base-font)*.5);text-align:center;font-size:calc(var(--base-font)*1.2);line-height:1.25;color:var(--text)}
@media(max-width:700px){.chart{gap:calc(var(--base-font)*.3)}.value,.label{font-size:calc(var(--base-font)*1.5)}.barArea{width:85%}}
</style>
