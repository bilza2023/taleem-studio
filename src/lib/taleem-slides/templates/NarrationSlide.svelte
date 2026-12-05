
<script>
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: items = slide.data || [];
    $: currentItem = [...items].reverse().find(item => currentTime >= item.showAt);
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
        {#if currentItem}
            {#if currentItem.name === "title"}
                <h1>{currentItem.content}</h1>

            {:else if currentItem.name === "heading"}
                <h2>{currentItem.content}</h2>

            {:else if currentItem.name === "para"}
                <p>{currentItem.content}</p>

            {:else if currentItem.name === "image"}
                <div class="image-container">
                    <img src={currentItem.content} alt="Lesson illustration" />
                </div>
            {/if}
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
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:calc(var(--base-font)*1.5);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
    overflow:hidden;
}

h1 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*2.2);
    line-height:1.3;
}

h2 {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*1.9);
    line-height:1.3;
    color:var(--accent);
}

p {
    margin:0;
    text-align:center;
    font-size:calc(var(--base-font)*1.7);
    line-height:1.55;
    white-space:pre-wrap;
}

.image-container {
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
}

img {
    display:block;
    max-width:100%;
    max-height:100%;
    width:auto;
    height:auto;
    object-fit:contain;
    border-radius:calc(var(--base-font)*.4);
}

@media(max-width:700px) {
    h1 { font-size:calc(var(--base-font)*2.8); }
    h2 { font-size:calc(var(--base-font)*2.4); }
    p { font-size:calc(var(--base-font)*2); }
}
</style>
