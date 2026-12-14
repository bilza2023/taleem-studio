
<script>
    import { afterUpdate } from "svelte";
    import EqLine from "./EqLine.svelte";
    import EqSidePanel from "./EqSidePanel.svelte";
    import { getRowHeight } from "./js/eqLayout.js";

    export let slide;
    export let width = 0;
    export let currentTime = 0;

    let timelineElement;
    let rowRefs = [];
    let lastIndex = -1;

    $: lines = slide?.data ?? [];

    $: currentIndex = lines.reduce(
        (index, line, i) => currentTime >= line.showAt ? i : index,
        -1
    );

    $: currentLine = currentIndex >= 0 ? lines[currentIndex] : lines[0];

    $: rowHeight = getRowHeight(lines.length);

    afterUpdate(() => {
        if (!timelineElement || currentIndex < 0) return;
        if (currentIndex === lastIndex) return;

        const direction = currentIndex > lastIndex ? 1 : -1;
        const targetIndex = lastIndex < 0
            ? currentIndex
            : Math.max(0, Math.min(lines.length - 1, currentIndex + direction));

        lastIndex = currentIndex;

        const targetRow = rowRefs[targetIndex];
        if (!targetRow) return;

        const containerRect = timelineElement.getBoundingClientRect();
        const rowRect = targetRow.getBoundingClientRect();

        const rowTop = rowRect.top - containerRect.top + timelineElement.scrollTop;
        const rowBottom = rowTop + rowRect.height;

        const viewTop = timelineElement.scrollTop;
        const viewBottom = viewTop + timelineElement.clientHeight;

        if (rowTop < viewTop) {
            timelineElement.scrollTop = rowTop;
        } else if (rowBottom > viewBottom) {
            timelineElement.scrollTop = rowBottom - timelineElement.clientHeight;
        }
    });
</script>

<div class="split">
    <div class="timelinePane">
        <div class="timeline" bind:this={timelineElement}>
            {#each lines as line, i}
                <div class="timelineRow" bind:this={rowRefs[i]}>
                    <EqLine
                        {line}
                        {rowHeight}
                        active={i === currentIndex}
                        lineNumber={i + 1}
                    />
                </div>
            {/each}
        </div>
    </div>

    <div class="sidePane">
        <EqSidePanel {currentLine} {width} variant="split"/>
    </div>
</div>

<style>
.split {
    width:100%;
    height:100%;
    min-width:0;
    min-height:0;
    display:grid;
    grid-template-columns:minmax(0,7fr) minmax(0,3fr);
    overflow:hidden;
    box-sizing:border-box;
}

.timelinePane {
    min-width:0;
    min-height:0;
    overflow:hidden;
    border-right:1px solid var(--player-border);
}

.timeline {
    width:100%;
    height:100%;
    min-height:0;
    overflow-y:auto;
    overflow-x:hidden;
    padding:16px;
    box-sizing:border-box;
    display:flex;
    flex-direction:column;
    gap:4px;
    scrollbar-width:none;
    -ms-overflow-style:none;
}

.timeline::-webkit-scrollbar {
    display:none;
    width:0;
    height:0;
}

.timelineRow {
    width:100%;
    min-width:0;
    flex:0 0 auto;
}

.sidePane {
    min-width:0;
    min-height:0;
    height:100%;
    overflow:hidden;
    padding:8px;
    box-sizing:border-box;
    background:color-mix(in srgb,var(--player-surface) 65%,black 35%);
}

@media(max-height:450px) {
    .timeline {
        padding:8px;
    }
}
</style>
