
<script>
    import { TaleemPlayerThemes } from "$lib/taleem-player";

    export let theme = TaleemPlayerThemes.Default;

    const themes = [
        { value: TaleemPlayerThemes.Default, label: "Default" },
        { value: TaleemPlayerThemes.Blue, label: "Blue" },
        { value: TaleemPlayerThemes.Brown, label: "Brown" }
    ];
</script>

<div class="theme-nav">
    <label>
        <span>Theme</span>
        <select bind:value={theme}>
            {#each themes as item}
                <option value={item.value}>{item.label}</option>
            {/each}
        </select>
    </label>
</div>

<style>
    .theme-nav {
        display: flex;
        align-items: center;
        width: 100%;
        min-height: 52px;
        padding: 7px 12px;
        box-sizing: border-box;
        background: #111827;
        border: 1px solid #2a3446;
        border-radius: 7px;
        color: #cbd5e1;
        font-size: 13px;
    }

    label {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    label span {
        color: #94a3b8;
    }

    select {
        height: 30px;
        min-width: 120px;
        padding: 4px 8px;
        border: 1px solid #334155;
        border-radius: 5px;
        background: #1e293b;
        color: #e2e8f0;
        font-size: 12px;
    }
</style>
