
<script>
    import EqLine from "./EqLine.svelte";
    import EqSidePanel from "./EqSidePanel.svelte";

    export let slide;
    export let width = 0;
    export let currentTime = 0;

    $: lines = slide?.data ?? [];

    // Find the latest equation line whose showAt has arrived.
    $: currentIndex = lines.reduce(
        (index, line, i) => currentTime >= line.showAt ? i : index,
        -1
    );

    $: currentLine = currentIndex >= 0 ? lines[currentIndex] : lines[0];

    // Keep only the previous line and the active line.
    $: startIndex = Math.max(0, currentIndex - 1);
    $: visibleLines = currentIndex >= 0
        ? lines.slice(startIndex, currentIndex + 1)
        : lines.slice(0, 1);
</script>

<div class="slide eq">
    <div class="lines">
        {#each visibleLines as line, visibleIndex}
            <div class="lineBlock">
                <EqLine
                    {line}
                    rowHeight={56}
                    active={line === currentLine}
                    lineNumber={startIndex + visibleIndex + 1}
                />

                {#if line === currentLine}
                    <EqSidePanel {currentLine} {width}/>
                {/if}
            </div>
        {/each}
    </div>
</div>

<style>
.eq {
    color:var(--player-text);
    width:100%;
    height:100%;
    min-width:0;
    min-height:0;
    box-sizing:border-box;
    overflow:hidden;
    display:flex;
    flex-direction:column;
}

.lines {
    width:100%;
    height:100%;
    min-width:0;
    min-height:0;
    box-sizing:border-box;
    overflow:hidden;
    display:flex;
    flex-direction:column;
    align-items:stretch;
}

.lineBlock {
    width:100%;
    min-width:0;
    flex:0 0 auto;
    box-sizing:border-box;
}
</style>
