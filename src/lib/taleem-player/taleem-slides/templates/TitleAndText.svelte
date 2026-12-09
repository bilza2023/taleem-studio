
<script>
    // src/lib/taleem-slides/templates/TitleAndText.svelte
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;

    $: title = slide.data.find(x => x.name === "title");
    $: subtitle = slide.data.find(x => x.name === "subtitle");

    // Support the editor's current "text" name and legacy "para".
    $: bodyText = slide.data.find(x => x.name === "text" || x.name === "para");

    $: baseFont = getBaseFont(width, height);
    $: variant = subtitle ? "subtitle" : "para";
</script>

{#if variant === "subtitle"}
    <section class="slide subtitle-layout" style={`--base-font:${baseFont}px;`}>
        {#if title}
            <div class="titleBox">
                <h1>{title.content}</h1>
            </div>
        {/if}

        {#if subtitle && currentTime >= subtitle.showAt}
            <div class="subtitleBox">
                <h2>{subtitle.content}</h2>
            </div>
        {/if}
    </section>
{:else}
    <section class="slide para-layout" style={`
        --base-font:${baseFont}px;
        --text:var(--player-text);
        --panel:var(--player-surface);
        --border:var(--player-border);
    `}>
        <div class="panel">
            {#if title}
                <div class="para-titleBox" class:visible={currentTime >= title.showAt}>
                    <h1>{title.content}</h1>
                </div>
            {/if}

            {#if bodyText && currentTime >= bodyText.showAt}
                <div class="paraBox visible">
                    <p>{bodyText.content}</p>
                </div>
            {/if}
        </div>
    </section>
{/if}

<style>
.slide {
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    box-sizing:border-box;
    color:var(--player-text);
}

/* Title + Subtitle */

.subtitle-layout {
    flex-direction:column;
    gap:calc(var(--base-font)*2.5);
    padding:calc(var(--base-font)*1.2);
}

.titleBox,
.subtitleBox {
    width:min(90%,1100px);
    padding:calc(var(--base-font)*.8);
    background:var(--player-surface);
    border:2px solid var(--player-border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
}

.subtitle-layout h1 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*2.5);
    line-height:1.15;
    color:var(--player-text);
}

.subtitle-layout h2 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*1.8);
    line-height:1.4;
    font-weight:400;
    color:var(--player-secondary);
}

/* Title + Text */

.para-layout {
    padding:var(--base-font);
    color:var(--text);
}

.panel {
    width:min(90%,1100px);
    display:flex;
    flex-direction:column;
    gap:var(--base-font);
}

.para-titleBox,
.paraBox {
    padding:calc(var(--base-font)*.8);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
    opacity:.15;
}

.para-titleBox.visible,
.paraBox.visible {
    opacity:1;
}

.para-layout h1 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*1.8);
    line-height:1.2;
}

.para-layout p {
    margin:0;
    font-size:var(--base-font);
    line-height:1.5;
    text-align:justify;
}

@media(max-width:700px) {
    .para-layout .paraBox p {
        font-size:calc(var(--base-font)*1.85);
    }
}
</style>
