
<script>
    import EqFocusLayout from "./EqFocusLayout.svelte";
    import EqSplitLayout from "./EqSplitLayout.svelte";

    export let slide;
    export let width = 0;
    export let currentTime = 0;

    $: layout = slide?.layout ?? "split";
</script>

{#if layout === "split"}
    <EqSplitLayout {slide} {width} {currentTime}/>
{:else}
    <EqFocusLayout {slide} {width} {currentTime}/>
{/if}
