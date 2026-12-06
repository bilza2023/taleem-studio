
<script>
    // /src/lib/taleem-slides/templates/ImageGrid.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: items = (slide.data ?? []).filter(x => x.name === "item" && x.content?.image);
    $: columns = Math.min(4, Math.max(1, Number(slide.columns) || 2));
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
        <div class="grid" style={`--columns:${columns}`}>
            {#each items as item}
                <div class="image-item" class:visible={currentTime >= (item.showAt ?? 0)}>
                    <div class="image-container">
                        <img
                            src={item.content.image}
                            alt={item.content.caption || "Gallery image"}
                        />
                    </div>
                    {#if item.content.caption}
                        <div class="caption">{item.content.caption}</div>
                    {/if}
                </div>
            {/each}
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
    width:min(95%,1100px);
    height:100%;
    min-height:0;
    display:flex;
    flex-direction:column;
    box-sizing:border-box;
}

.grid {
    flex:1;
    min-height:0;
    display:grid;
    grid-template-columns:repeat(var(--columns),minmax(0,1fr));
    grid-auto-rows:minmax(0,1fr);
    gap:calc(var(--base-font)*.7);
}

.image-item {
    min-width:0;
    min-height:0;
    display:flex;
    flex-direction:column;
    justify-content:center;
    align-items:center;
    gap:calc(var(--base-font)*.5);
    padding:calc(var(--base-font)*.6);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
    text-align:center;
    opacity:.15;
}

.image-item.visible {
    opacity:1;
    border-color:var(--accent);
}

.image-container {
    flex:1;
    min-height:0;
    width:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    overflow:hidden;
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

.caption {
    flex:0 0 auto;
    font-size:calc(var(--base-font)*1.1);
    line-height:1.3;
    font-weight:600;
}

@media(max-width:700px) {
    .grid {
        grid-template-columns:repeat(min(var(--columns),2),minmax(0,1fr));
    }

    .caption {
        font-size:calc(var(--base-font)*1.3);
    }
}
</style>
