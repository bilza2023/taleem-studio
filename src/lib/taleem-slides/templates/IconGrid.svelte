
<script>
    // /src/lib/taleem-slides/templates/IconGrid.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: items = slide.data.filter(x => x.name === "item");
    $: columns = slide.columns || 2;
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
                <div class="icon-item" class:visible={currentTime >= item.showAt}>
                    <div class="icon">{item.content.icon}</div>
                    {#if item.content.text}
                        <div class="label">{item.content.text}</div>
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
    display:flex;
    flex-direction:column;
    box-sizing:border-box;
}

.grid {
    flex:1;
    min-height:0;
    display:grid;
    grid-template-columns:repeat(var(--columns),minmax(0,1fr));
    grid-auto-rows:1fr;
    gap:calc(var(--base-font)*.7);
}

.icon-item {
    min-width:0;
    min-height:0;
    display:flex;
    flex-direction:column;
    justify-content:center;
    align-items:center;
    gap:calc(var(--base-font)*.5);
    padding:calc(var(--base-font)*.7);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
    text-align:center;
    opacity:.15;
}

.icon-item.visible {
    opacity:1;
    border-color:var(--accent);
}

.icon {
    font-size:calc(var(--base-font)*3);
    line-height:1.2;
}

.label {
    font-size:calc(var(--base-font)*1.1);
    line-height:1.3;
    font-weight:600;
}

@media(max-width:700px) {
    .icon {
        font-size:calc(var(--base-font)*3.5);
    }

    .label {
        font-size:calc(var(--base-font)*1.3);
    }
}
</style>
