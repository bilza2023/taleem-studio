
<script>
    import { themes } from "$lib/taleem-player/themes";

    export let value = "default";
    export let onUse = () => {};

    function handleChange() {
        onUse(value);
    }
</script>

<div class="theme-picker">
    <label>
        <span>Theme</span>
        <select bind:value onchange={handleChange}>
            {#each themes as theme}
                <option value={theme.slug}>{theme.label}</option>
            {/each}
        </select>
    </label>
</div>

<style>
    .theme-picker {
        display:flex;
        align-items:center;
    }

    label {
        display:flex;
        align-items:center;
        gap:7px;
        white-space:nowrap;
    }

    label span {
        color:#94a3b8;
        font-size:12px;
    }

    select {
        height:30px;
        width:130px;
        padding:4px 8px;
        box-sizing:border-box;
        border:1px solid #334155;
        border-radius:5px;
        background:#1e293b;
        color:#e2e8f0;
        font-size:12px;
    }
</style>
