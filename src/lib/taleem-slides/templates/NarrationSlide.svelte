<script>
    // /src/lib/taleem-slides/templates/NarrationSlide.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: heading = slide.data.find(x => x.name === "heading");
    $: narration = slide.data.find(x => x.name === "narration");
    $: baseFont = getBaseFont(width, height);
</script>

<section class="slide" style={`
    --base-font:${baseFont}px;
    --text:${theme.text};
    --panel:${theme.panel};
    --border:${theme.border};
    --accent:${theme.accent};
`}>
    <div class="panel">
        {#if heading}
            <h1 class:visible={currentTime >= heading.showAt}>
                {heading.content}
            </h1>
        {/if}

        {#if narration}
            <div class="narration" class:visible={currentTime >= narration.showAt}>
                {narration.content}
            </div>
        {/if}
    </div>
</section>

<style>
    .slide {
        width:100%;
        height:100%;
        display:flex;
        justify-content:center;
        align-items:center;
        padding:calc(var(--base-font)*1.2);
        box-sizing:border-box;
        color:var(--text);
    }

    .panel {
        width:min(90%,1100px);
        max-height:100%;
        display:flex;
        flex-direction:column;
        justify-content:center;
        gap:calc(var(--base-font)*1);
        padding:calc(var(--base-font)*1.5);
        background:var(--panel);
        border:2px solid var(--border);
        border-radius:calc(var(--base-font)*.45);
        box-sizing:border-box;
        overflow:auto;
    }

    h1 {
        margin:0;
        text-align:center;
        font-size:calc(var(--base-font)*1.5);
        line-height:1.2;
        opacity:.15;
    }

    h1.visible {
        opacity:1;
    }

    .narration {
        font-size:calc(var(--base-font)*1.5);
        line-height:1.55;
        text-align:center;
        white-space:pre-wrap;
        opacity:.15;
    }

    .narration.visible {
        opacity:1;
    }

    @media(max-width:700px) {
        .panel {
            width:95%;
            padding:calc(var(--base-font)*1.2);
        }

        h1 {
            font-size:calc(var(--base-font)*1.8);
        }

        .narration {
            font-size:calc(var(--base-font)*1.8);
        }
    }
</style>