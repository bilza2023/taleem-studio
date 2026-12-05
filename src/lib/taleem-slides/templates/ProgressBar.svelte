
<script>
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: progress = slide.data.find(x => x.name === "progress");
    $: bar = progress?.content;
    $: visible = progress && currentTime >= progress.showAt;
    $: value = Math.max(0, Math.min(100, Number(bar?.value) || 0));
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
        {#if bar}
            <h1>{bar.label}</h1>

            <div class="track">
                <div
                    class="fill"
                    class:visible={visible}
                    style={`--progress:${value}%`}
                ></div>
            </div>

            <div class="percent">{value}%</div>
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
    width:min(92%,1200px);
    height:100%;
    display:flex;
    flex-direction:column;
    justify-content:center;
    box-sizing:border-box;
}

h1 {
    margin:0 0 calc(var(--base-font)*1);
    text-align:center;
    font-size:calc(var(--base-font)*2);
    line-height:1.2;
    color:var(--text);
}

.track {
    width:100%;
    height:calc(var(--base-font)*1.2);
    flex:0 0 auto;
    overflow:hidden;
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:999px;
    box-sizing:border-box;
}

.fill {
    width:var(--progress);
    height:100%;
    background:var(--player-primary, var(--accent));
    border-radius:inherit;
    opacity:.15;
    transition:opacity .2s;
}

.fill.visible {
    opacity:1;
}

.percent {
    margin-top:calc(var(--base-font)*1);
    text-align:center;
    font-size:calc(var(--base-font)*2);
    font-weight:600;
    color:var(--text);
}

@media(max-width:700px) {
    h1 {
        font-size:calc(var(--base-font)*2.5);
    }

    .percent {
        font-size:calc(var(--base-font)*2.5);
    }
}
</style>
