
<script>
  import { SlideTypes } from 'taleem-core';

  export let add;
  export let onDownload;
  export let onSave;
  export let onToggleRightBar;

  const groups = [
    [
      { type: SlideTypes.TitleAndText, icon: '🅣' },
      { type: SlideTypes.BulletList, icon: '☰' },
      { type: SlideTypes.TwoColumnText, icon: '⫷⫸' }
    ],
    [
      { type: SlideTypes.ImageSlide, icon: '🖼️' },
      { type: SlideTypes.ImageWithText, icon: '🖼️💬' },
      { type: SlideTypes.ImageAndBullets, icon: '🖼️➡️' },
      { type: SlideTypes.ImageGrid, icon: '▦' }
    ],
    [
      { type: SlideTypes.Eq, icon: '∑' },
      { type: SlideTypes.Table, icon: '▦' },
      { type: SlideTypes.BarChart, icon: '📊' },
      { type: SlideTypes.ProgressBar, icon: '📈' }
    ],
    [
      { type: SlideTypes.IconGrid, icon: '💡' },
      { type: SlideTypes.NarrationSlide, icon: '🎙️' }
    ],
    [
      { type: SlideTypes.Quote, icon: '❝❞' }
    ]
  ];
</script>

<div class="nav">
  <div class="slide-buttons">
    {#each groups as group, g}
      {#if g > 0}
        <span class="divider"></span>
      {/if}
      {#each group as button}
        <button on:click={() => add?.(button.type)} title={button.type}>
          {button.icon}
        </button>
      {/each}
    {/each}
  </div>

  <div class="controls">
    <button on:click={onDownload} title="Download deck (.taleem)">⬇</button>
    <button on:click={onSave} title="Save">💾</button>
    <button on:click={onToggleRightBar} title="Toggle right sidebar">◧</button>
  </div>
</div>

<style>
  .nav {
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    width:100%;
    padding:8px 12px;
    box-sizing:border-box;
    background:#111827;
    border:1px solid #2a3446;
    border-radius:8px;
  }
  .slide-buttons,.controls {
    display:flex;
    flex-wrap:wrap;
    gap:6px;
    align-items:center;
  }
  .slide-buttons { flex:1; min-width:0; }
  .controls { flex-shrink:0; margin-left:auto; }
  .divider {
    width:1px;
    height:28px;
    background:#364258;
    margin:0 6px;
  }
  button {
    width:36px;
    height:36px;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:0;
    font-size:16px;
    background:#1c2435;
    color:white;
    border:1px solid #324158;
    border-radius:7px;
    cursor:pointer;
    transition:background .15s,border-color .15s,transform .1s;
  }
  button:hover {
    background:#2b3952;
    border-color:#5fa8ff;
    transform:translateY(-1px);
  }
  button:active { transform:translateY(0); }
</style>
