
<script>
    import Math from "../../utils/Math.svelte";

    export let line;
    export let active = false;
    export let rowHeight = 56;
    export let lineNumber = 1;

    // Support both legacy `type` and editor `name`.
    $: lineType = line?.type ?? line?.name ?? "text";
    $: isMath = lineType === "math";
    $: isHeading = lineType === "heading";
</script>

<div class="line" class:active class:heading={isHeading}
    style={`min-height:${rowHeight}px;`}>
    <div class="number">{lineNumber}</div>

    <div class="content">
        {#if isMath}
            <Math tex={line.content} displayMode={true}/>
        {:else}
            <span class="contentSpan" class:headingText={isHeading}>
                {line.content}
            </span>
        {/if}
    </div>
</div>

<style>
.line{
    width:100%;
    min-height:calc(var(--base-font)*3);
    padding:calc(var(--base-font)*.7) calc(var(--base-font)*1.2);
    margin-bottom:calc(var(--base-font)*.5);
    box-sizing:border-box;
    display:flex;
    align-items:center;
    justify-content:center;
    background:var(--player-surface);
    border:2px solid var(--player-border);
    border-radius:calc(var(--base-font)*.4);
    color:var(--player-text);
    font-size:calc(var(--base-font)*1.2);
    transition:border-color .35s ease,box-shadow .35s ease,background .35s ease,transform .35s ease;
}

.number{display:none}

.content{width:100%;text-align:center;color:inherit}
.contentSpan{font-size:calc(var(--base-font)*1.5);font-weight:400;line-height:1.4}

.content :global(.katex){font-size:max(1.2em,24px)}

/* Heading: visually distinct from ordinary text */
.line.heading{
    background:color-mix(in srgb,var(--player-primary) 16%,var(--player-surface));
    border-color:color-mix(in srgb,var(--player-primary) 55%,var(--player-border));
    color:var(--player-primary);
}

.headingText{
    font-weight:750;
    font-size:calc(var(--base-font)*1.7);
    line-height:1.3;
}

/* Active line */
.line.active{
    border-left:calc(var(--base-font)*.3) solid var(--player-primary);
    box-shadow:0 0 calc(var(--base-font)*.5)
        color-mix(in srgb,var(--player-primary) 25%,transparent);
    transform:scale(1.01);
}

.line.active:not(.heading){
    background:color-mix(in srgb,var(--player-surface) 90%,var(--player-text) 15%);
}
</style>
