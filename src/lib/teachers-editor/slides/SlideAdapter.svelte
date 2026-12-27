
<script>
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();
export let slideIndex = -1;
  export let slide = null;
  export let viewMode = 'editor';
  export let runningTime;
  export let currentTime = 0;
  export let width = 0;
  export let height = 0;
  export let theme = {};
  export let background = {};
  export let backgroundImageUrl = '';

  // Editors
  import QuoteEditor from './templates/QuoteEditor.svelte';
  import TitleAndTextEditor from './templates/TitleAndTextEditor.svelte';
  import BulletListEditor from './templates/BulletListEditor.svelte';
  import TwoColumnTextEditor from './templates/TwoColumnTextEditor.svelte';
  import ImageSlideEditor from './templates/ImageSlideEditor.svelte';
  import ImageWithTextEditor from './templates/ImageWithTextEditor.svelte';
  import ImageAndBulletsEditor from './templates/ImageAndBulletsEditor.svelte';
  import TableEditor from './templates/TableEditor.svelte';
  import BarChartEditor from './templates/BarChartEditor.svelte';
  import ProgressBarEditor from './templates/ProgressBarEditor.svelte';
  import IconGridEditor from './templates/IconGridEditor.svelte';
  import ImageGridEditor from './templates/ImageGridEditor.svelte';
  import EqEditor from './templates/EqEditor.svelte';
  import NarrationSlideEditor from './templates/NarrationSlideEditor.svelte';

  // Players
  import QuotePlayer from './players/QuotePlayer.svelte';
  import TitleAndTextPlayer from './players/TitleAndTextPlayer.svelte';
  import BulletListPlayer from './players/BulletListPlayer.svelte';
  import TwoColumnTextPlayer from './players/TwoColumnTextPlayer.svelte';
  import ImageSlidePlayer from './players/ImageSlidePlayer.svelte';
  import ImageWithTextPlayer from './players/ImageWithTextPlayer.svelte';
  import ImageAndBulletsPlayer from './players/ImageAndBulletsPlayer.svelte';
  import TablePlayer from './players/TablePlayer.svelte';
  import BarChartPlayer from './players/BarChartPlayer.svelte';
  import ProgressBarPlayer from './players/ProgressBarPlayer.svelte';
  import IconGridPlayer from './players/IconGridPlayer.svelte';
  import ImageGridPlayer from './players/ImageGridPlayer.svelte';
  import EqPlayer from './players/EqPlayer.svelte';
  import NarrationSlidePlayer from './players/NarrationSlidePlayer.svelte';

  const components = {
    titleAndText: { editor: TitleAndTextEditor, player: TitleAndTextPlayer },
    bulletList: { editor: BulletListEditor, player: BulletListPlayer },
    quoteSlide: { editor: QuoteEditor, player: QuotePlayer },
    twoColumnText: { editor: TwoColumnTextEditor, player: TwoColumnTextPlayer },
    imageSlide: { editor: ImageSlideEditor, player: ImageSlidePlayer },
    imageWithText: { editor: ImageWithTextEditor, player: ImageWithTextPlayer },
    imageAndBullets: { editor: ImageAndBulletsEditor, player: ImageAndBulletsPlayer },
    table: { editor: TableEditor, player: TablePlayer },
    barChart: { editor: BarChartEditor, player: BarChartPlayer },
    progressBar: { editor: ProgressBarEditor, player: ProgressBarPlayer },
    iconGrid: { editor: IconGridEditor, player: IconGridPlayer },
    imageGrid: { editor: ImageGridEditor, player: ImageGridPlayer },
    eq: { editor: EqEditor, player: EqPlayer },
    narrationSlide: { editor: NarrationSlideEditor, player: NarrationSlidePlayer }
  };

  $: component = components[slide?.type]?.[viewMode] ?? null;

  function handleUpdate(event) {
    dispatch('update', event.detail);
  }

  function handleSetMode(event) {
    dispatch('setMode', event.detail);
  }
</script>

{#if component}
<svelte:component
  this={component}
  {slide}
  {slideIndex}
  {runningTime}
  {currentTime}
  {width}
  {height}
  {theme}
  {background}
  {backgroundImageUrl}
  on:update={handleUpdate}
  on:setMode={handleSetMode}
/>
{:else}
  <div class="unsupported">Unsupported slide type: {slide?.type ?? 'Unknown'}</div>
{/if}

<style>
  .unsupported { padding:20px; color:#999; text-align:center; }
</style>
