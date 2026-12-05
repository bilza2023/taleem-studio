<script>
    // /src/lib/taleem-slides/templates/IconGrid.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: title = slide.data.find(x => x.name === "title");
    $: icons = slide.data.filter(x => x.name === "icon");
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
        {#if title}
            <h1 class:visible={currentTime >= title.showAt}>{title.content}</h1>
        {/if}

        <div class="grid">
            {#each icons as item}
                <div class="icon-item" class:visible={currentTime >= item.showAt}>
                    <div class="icon">{item.content}</div>
                    {#if item.label}
                        <div class="label">{item.label}</div>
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
        gap:calc(var(--base-font)*.8);
        box-sizing:border-box;
    }

    h1 {
        flex:0 0 auto;
        margin:0;
        text-align:center;
        font-size:calc(var(--base-font)*1.6);
        line-height:1.2;
        opacity:.15;
    }

    h1.visible {
        opacity:1;
    }

    .grid {
        flex:1;
        min-height:0;
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
        grid-auto-rows:1fr;
        gap:calc(var(--base-font)*.6);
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
        .grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
        }

        h1 {
            font-size:calc(var(--base-font)*1.8);
        }

        .icon {
            font-size:calc(var(--base-font)*3.5);
        }

        .label {
            font-size:calc(var(--base-font)*1.3);
        }
    }
</style>