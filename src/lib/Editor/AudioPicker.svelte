
<script>
    import { onMount } from "svelte";
    import { send } from "$lib/send/index.js";

    export let audio = "";
    export let onUse = () => {};
    export let onRemove = () => {};

    let files = [];
    let selected = audio || "";
    let loading = true;
    let loadError = "";

    onMount(load);

    function normalize(res) {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.items)) return res.items;
        if (Array.isArray(res?.files)) return res.files;
        if (Array.isArray(res?.audio)) return res.audio;
        return [];
    }

    async function load() {
        try {
            const res = await send("audio", "list", {});
            files = normalize(res);
            if (!selected && files.length) selected = files[0].slug;
        } catch (err) {
            console.error("AudioPicker:", err);
            loadError = err.message || "Unable to load audio";
        } finally {
            loading = false;
        }
    }

    function useAudio() {
        if (selected) onUse(selected);
    }

    function clearAudio() {
        selected = "";
        onRemove();
    }

    $: if (audio && selected !== audio) selected = audio;
</script>

<div class="audio-picker">

    <div class="current">
        <span class="label">Current</span>
        <strong title={audio || "No audio assigned"}>
            {audio || "No audio assigned"}
        </strong>
    </div>

    <div class="library-controls">
        <label class="library">
            <span class="label">Library</span>
            <select bind:value={selected} disabled={loading || !!loadError || !files.length}>
                <option value="" disabled>Select audio</option>
                {#each files as file}
                    <option value={file.slug}>{file.slug}</option>
                {/each}
            </select>
        </label>

        <button class="use" type="button" onclick={useAudio} disabled={!selected || loading}>
            Use
        </button>

        <button class="remove" type="button" onclick={clearAudio} disabled={!audio}>
            Remove
        </button>
    </div>

    {#if loading}
        <span class="status">Loading...</span>
    {:else if loadError}
        <span class="error">{loadError}</span>
    {:else if !files.length}
        <span class="status">No audio files found</span>
    {/if}

</div>

<style>
    .audio-picker {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: 24px;
        width: 100%;
        min-width: 0;
    }

    .current {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;
        min-width: 110px;
        max-width: 190px;
        flex: 0 1 auto;
    }

    .current strong {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        font-weight: 600;
        color: #e2e8f0;
    }

    .library-controls {
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        gap: 9px;
        min-width: 0;
        flex: 1;
    }

    .label {
        color: #94a3b8;
        font-size: 11px;
        white-space: nowrap;
    }

    .library {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
    }

    select {
        width: 175px;
        height: 32px;
        padding: 4px 8px;
        box-sizing: border-box;
        border: 1px solid #334155;
        border-radius: 5px;
        background: #1e293b;
        color: #e2e8f0;
        font-size: 12px;
        min-width: 0;
    }

    button {
        height: 32px;
        padding: 0 13px;
        border: 1px solid #475569;
        border-radius: 5px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
    }

    button:disabled {
        opacity: .4;
        cursor: not-allowed;
    }

    .use {
        background: #e2e8f0;
        color: #0f172a;
    }

    .use:hover:not(:disabled) {
        background: #fff;
    }

    .remove {
        background: #3b2028;
        border-color: #74404b;
        color: #fca5a5;
    }

    .remove:hover:not(:disabled) {
        background: #512832;
    }

    .status,
    .error {
        font-size: 11px;
        white-space: nowrap;
    }

    .status { color: #94a3b8; }
    .error { color: #fca5a5; }

    @media (max-width: 750px) {
        .audio-picker {
            flex-wrap: wrap;
            gap: 10px;
        }

        .current {
            flex: 1 1 100%;
            max-width: none;
        }

        .library-controls {
            flex-wrap: wrap;
        }
    }
</style>
