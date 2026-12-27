

<script>
  import TitleAndTextPlayer from '../slides/players/TitleAndTextPlayer.svelte';
  import BulletListPlayer from '../slides/players/BulletListPlayer.svelte';
  import TwoColumnTextPlayer from '../slides/players/TwoColumnTextPlayer.svelte';
  import QuotePlayer from '../slides/players/QuotePlayer.svelte';
  import ImageSlidePlayer from '../slides/players/ImageSlidePlayer.svelte';
  import ImageWithTextPlayer from '../slides/players/ImageWithTextPlayer.svelte';
  import ImageAndBulletsPlayer from '../slides/players/ImageAndBulletsPlayer.svelte';
  import TablePlayer from '../slides/players/TablePlayer.svelte';
  import BarChartPlayer from '../slides/players/BarChartPlayer.svelte';
  import ProgressBarPlayer from '../slides/players/ProgressBarPlayer.svelte';
  import IconGridPlayer from '../slides/players/IconGridPlayer.svelte';
  import ImageGridPlayer from '../slides/players/ImageGridPlayer.svelte';
  import EqPlayer from '../slides/players/EqPlayer.svelte';
  import NarrationSlidePlayer from '../slides/players/NarrationSlidePlayer.svelte';

  export let slide = {};
  export let background = {};
  export let backgroundImageUrl = '';
  export let theme = {};

  const players = {
    titleAndText: TitleAndTextPlayer,
    bulletList: BulletListPlayer,
    twoColumnText: TwoColumnTextPlayer,
    quoteSlide: QuotePlayer,
    imageSlide: ImageSlidePlayer,
    imageWithText: ImageWithTextPlayer,
    imageAndBullets: ImageAndBulletsPlayer,
    table: TablePlayer,
    barChart: BarChartPlayer,
    progressBar: ProgressBarPlayer,
    iconGrid: IconGridPlayer,
    imageGrid: ImageGridPlayer,
    eq: EqPlayer,
    narrationSlide: NarrationSlidePlayer
  };

  $: Player = players[slide?.type];
</script>

<div class="thumbnail-player">
  {#if Player}
    <svelte:component
      this={Player}
      {slide}
      width={320}
      height={180}
      displayMode="thumbnail"
      currentTime={999999}
      {theme}
      {background}
      {backgroundImageUrl}
    />
  {:else}
    <div class="unsupported">
      {slide?.type ?? 'Unknown slide'}
    </div>
  {/if}
</div>

<style>
  .thumbnail-player {
    width: 100%;
    height: 100%;
    overflow: hidden;
    position: relative;
    background: #0c0f18;
    pointer-events: none;
  }

  .thumbnail-player :global(.slide) {
    width: 100%;
    height: 100%;
  }

  .unsupported {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #aaa;
    font-size: 12px;
  }
</style>
