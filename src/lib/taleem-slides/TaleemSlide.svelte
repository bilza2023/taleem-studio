
<script>
    // /src/lib/taleem-slides/TaleemSlide.svelte

    import { SlideType } from "$lib/taleem-specs/enums/SlideType.js";
    import { TaleemPlayerThemes } from "./themes/index.js";
    import { getBaseFont } from "./utils/layout.js";

    import TitleAndSubtitle from "./templates/TitleAndSubtitle.svelte";
    import BulletList from "./templates/BulletList.svelte";
    import TwoColumnText from "./templates/TwoColumnText.svelte";
    import Quote from "./templates/Quote.svelte";
    import ImageSlide from "./templates/ImageSlide.svelte";

    import Table from "./templates/Table.svelte";
    import BarChart from "./templates/BarChart.svelte";
    import ProgressBar from "./templates/ProgressBar.svelte";
    import Eq from "./templates/eq/Eq.svelte";

    import NarrationSlide from "./templates/NarrationSlide.svelte";
    import IconGrid from "./templates/IconGrid.svelte";
    import ImageGrid from "./templates/ImageGrid.svelte";
    import ImageWithText from "./templates/ImageWithText.svelte";
    import ImageAndBullets from "./templates/ImageAndBullets.svelte";

    export let slide;
    export let theme;
    export let currentTime = 0;
    export let width = 844;
    export let height = 390;

    $: resolvedTheme = TaleemPlayerThemes[theme] ?? TaleemPlayerThemes.default;
    $: baseFont = getBaseFont(width, height);
</script>

{#if slide}
    <div
        class="slide"
        style="
            --slide-width:{width}px;
            --slide-height:{height}px;
            --base-font:{baseFont}px;
            --player-background:{resolvedTheme.background};
            --player-primary:{resolvedTheme.primary};
            --player-secondary:{resolvedTheme.secondary};
            --player-surface:{resolvedTheme.surface};
            --player-text:{resolvedTheme.text};
            --player-muted:{resolvedTheme.muted};
            --player-border:{resolvedTheme.border};
        "
    >
        {#if slide.type === SlideType.TitleAndText}
            <TitleAndSubtitle {slide} {currentTime} {width} {height}/>

        {:else if slide.type === SlideType.BulletList}
            <BulletList {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.TwoColumnText}
            <TwoColumnText {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.Quote}
            <Quote {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.ImageSlide}
            <ImageSlide {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.ImageWithText}
            <ImageWithText {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.ImageAndBullets}
            <ImageAndBullets {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.Table}
            <Table {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.BarChart}
            <BarChart {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.ProgressBar}
            <ProgressBar {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.IconGrid}
            <IconGrid {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.ImageGrid}
            <ImageGrid {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {:else if slide.type === SlideType.Eq}
            <Eq {slide} {currentTime} {width} {height}/>

        {:else if slide.type === SlideType.NarrationSlide}
            <NarrationSlide {slide} {currentTime} {width} {height} theme={resolvedTheme}/>

        {/if}
    </div>
{/if}

<style>
.slide {
    width:100%;
    height:100%;
    min-width:0;
    min-height:0;
    box-sizing:border-box;
    overflow:hidden;
    color:var(--player-text);
    background:transparent;
}
</style>
