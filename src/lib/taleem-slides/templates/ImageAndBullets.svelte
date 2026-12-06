
<script>
    // /src/lib/taleem-slides/templates/ImageAndBullets.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: title = slide.data.find(x => x.name === "title");
    $: image = slide.data.find(x => x.name === "image");
    $: bullets = slide.data.filter(x => x.name === "bullet");
    $: baseFont = getBaseFont(width, height);
    $: layout = slide.layout === "image-right" ? "image-right" : "image-left";
</script>

<section class="slide" style={`
    --base-font:${baseFont}px;
    --text:${theme.text};
    --panel:${theme.panel};
    --border:${theme.border};
    --accent:${theme.accent};
`}>
    <div class="panel" class:image-right={layout === "image-right"}>
        {#if image}
            <div class="image-container" class:visible={currentTime >= image.showAt}>
                <img src={image.content} alt={title?.content || "Slide image"} />
            </div>
        {/if}

        <div class="content">
            {#if title}
                <h1 class:visible={currentTime >= title.showAt}>{title.content}</h1>
            {/if}

            <div class="bullets">
                {#each bullets as bullet}
                    <div class="bullet" class:visible={currentTime >= bullet.showAt}>
                        {bullet.content}
                    </div>
                {/each}
            </div>
        </div>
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
        width:min(95%,1200px);
        height:100%;
        min-height:0;
        display:flex;
        align-items:stretch;
        gap:calc(var(--base-font)*1);
        box-sizing:border-box;
    }

    .panel.image-right {
        flex-direction:row-reverse;
    }

    .image-container {
        flex:1 1 0;
        min-width:0;
        min-height:0;
        display:flex;
        justify-content:center;
        align-items:center;
        padding:calc(var(--base-font)*.5);
        background:var(--panel);
        border:2px solid var(--border);
        border-radius:calc(var(--base-font)*.45);
        box-sizing:border-box;
        opacity:.15;
    }

    .image-container.visible {
        opacity:1;
        border-color:var(--accent);
    }

    img {
        display:block;
        width:100%;
        height:100%;
        max-width:100%;
        max-height:100%;
        object-fit:contain;
        border-radius:calc(var(--base-font)*.25);
    }

    .content {
        flex:1 1 0;
        min-width:0;
        min-height:0;
        display:flex;
        flex-direction:column;
        justify-content:center;
        gap:calc(var(--base-font)*.7);
    }

    h1 {
        flex:0 0 auto;
        margin:0;
        font-size:calc(var(--base-font)*1.6);
        line-height:1.2;
        text-align:center;
        opacity:.15;
    }

    h1.visible {
        opacity:1;
    }

    .bullets {
        flex:1;
        min-height:0;
        display:grid;
        grid-auto-rows:1fr;
        gap:calc(var(--base-font)*.5);
    }

    .bullet {
        min-height:0;
        display:flex;
        align-items:center;
        padding:calc(var(--base-font)*.5) calc(var(--base-font)*.8);
        background:var(--panel);
        border:2px solid var(--border);
        border-radius:calc(var(--base-font)*.45);
        font-size:calc(var(--base-font)*1.25);
        line-height:1.3;
        box-sizing:border-box;
        opacity:.15;
    }

    .bullet.visible {
        opacity:1;
        border-color:var(--accent);
    }

    @media(max-width:700px) {
        .panel {
            flex-direction:column;
            gap:calc(var(--base-font)*.6);
        }

        .panel.image-right {
            flex-direction:column-reverse;
        }

        .image-container {
            flex:1 1 0;
            width:100%;
        }

        .content {
            flex:1 1 0;
        }

        h1 {
            font-size:calc(var(--base-font)*1.8);
        }

        .bullet {
            font-size:calc(var(--base-font)*1.5);
        }
    }
</style>
