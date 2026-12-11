
<script>
    import { getBaseFont } from "../utils/layout.js";
    import { ContentType } from "$lib/taleem-player/enums";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: items = slide.data || [];

    // Sequential narration: only the latest active item is displayed.
    $: currentItem = [...items].reverse().find(
        item => currentTime >= (item.showAt ?? 0)
    );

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
            {#if currentItem.name === ContentType.TITLE}
                <h1>{currentItem.content}</h1>

            {:else if currentItem.name === ContentType.HEADING}
                <h2>{currentItem.content}</h2>

            {:else if currentItem.name === ContentType.PARA}
                <p>{currentItem.content}</p>

            {:else if currentItem.name === ContentType.IMAGE}
                <div class="image-container">
                    <img src={currentItem.content} alt="Lesson illustration"/>
                </div>

            {:else if currentItem.name === ContentType.ICON}
                <div class="icon-content">
                    <div class="visual-icon">{currentItem.content?.icon}</div>
                    <p class="icon-caption">{currentItem.content?.caption}</p>
                </div>
            {/if}
        {/if}
    </div>
</section>

<style>
/* PLAYER STYLES */

.slide{
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:calc(var(--base-font));
    box-sizing:border-box;
    color:var(--text);
}

.panel{
    width:min(90%,1100px);
    min-height:0;
    display:flex;
    flex-direction:column;
    justify-content:center;
    align-items:center;
    gap:calc(var(--base-font));
    padding:calc(var(--base-font)*1.5);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    box-sizing:border-box;
}

h1{
    margin:0;
    width:100%;
    text-align:center;
    font-size:calc(var(--base-font)*1.8);
    line-height:1.2;
}

h2{
    margin:0;
    width:100%;
    text-align:center;
    font-size:calc(var(--base-font)*1.5);
    line-height:1.3;
}

p{
    margin:0;
    width:100%;
    font-size:calc(var(--base-font)*1);
    line-height:1.5;
    text-align:justify;
}

.image-container{
    width:100%;
    min-height:0;
    display:flex;
    justify-content:center;
    align-items:center;
}

img{
    display:block;
    max-width:100%;
    max-height:65vh;
    width:auto;
    height:auto;
    object-fit:contain;
    border-radius:calc(var(--base-font)*.25);
}

.icon-content{
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    gap:calc(var(--base-font)*.7);
    text-align:center;
}

.visual-icon{
    font-size:calc(var(--base-font)*5);
    line-height:1.2;
}

.icon-caption{
    text-align:center;
    font-size:calc(var(--base-font)*1.2);
}

@media(max-width:700px){
    h1{font-size:calc(var(--base-font)*1.8)}
    h2{font-size:calc(var(--base-font)*1.6)}
    p{font-size:calc(var(--base-font)*1.85)}
    .visual-icon{font-size:calc(var(--base-font)*4)}
}

/* EDITOR STYLES — PRESERVED */

.narration-editor{display:flex;flex-direction:column;gap:5px}
.toolbar,.item-header,.picker-header{display:flex;align-items:center;justify-content:space-between;gap:6px}
.toolbar{font-size:12px;color:var(--theme-text)}
.toolbar span{font-size:11px;opacity:.65}
.item{padding:6px 8px;border:1px solid var(--theme-border);border-radius:5px;display:grid;gap:5px}
.item-header{font-size:12px;color:var(--theme-text);text-transform:capitalize}
.timing{display:flex;align-items:center;gap:4px;font-size:11px}
.timing input{width:62px;padding:3px 5px;background:#0d192e;border:1px solid #2b4264;border-radius:3px;color:#e2e8f0}
button{padding:3px 7px;cursor:pointer;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:3px;color:var(--theme-text)}
.icon-editor{display:flex;align-items:center;gap:8px}
.icon-preview{width:46px;min-width:46px;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0d192e;border:1px solid #2b4264}
.icon-preview span{font-size:23px}
.icon-preview small{font-size:9px;color:#94a3b8}
.caption-field{flex:1;min-width:0;display:grid;gap:3px}
.caption-field label{font-size:11px;color:var(--theme-text)}
textarea,input{box-sizing:border-box;background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:3px;padding:5px}
textarea{width:100%;resize:vertical}
:global(textarea){min-height:38px!important}
.picker{padding:8px;background:var(--theme-panel);border:1px solid var(--theme-border);border-radius:5px;display:grid;gap:7px}
.picker-header{font-size:12px;color:var(--theme-text)}
.search{width:100%}
.icon-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(60px,1fr));gap:4px;max-height:210px;overflow-y:auto;padding:2px}
.icon-option{min-width:0;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#0d192e;border:1px solid #2b4264}
.icon-option span{font-size:22px}
.icon-option small{font-size:8px;color:#aebed1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.custom{display:grid;gap:5px;padding-top:7px;border-top:1px solid var(--theme-border);color:var(--theme-text);font-size:11px}
.custom-row{display:flex;align-items:center;gap:8px}
.custom-row input{flex:1;min-width:0}
.custom-row span{font-size:24px}
.custom small{color:#94a3b8}
.custom button{justify-self:end}
.add-item{display:flex;flex-wrap:wrap;gap:5px}
@media(max-width:500px){
    .item-header{align-items:flex-start;flex-direction:column}
    .icon-editor{align-items:flex-start}
}
</style>
