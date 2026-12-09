
<script>
    import ImagePicker from "$lib/components/ImagePicker.svelte";
    import AudioPicker from "./AudioPicker.svelte";
    import ThemePicker from "./ThemePicker.svelte";

    export let theme = "default";
    export let onThemeChange = () => {};

    export let background = {
        backgroundColor: "#000000",
        backgroundImage: null,
        backgroundImageOpacity: 1
    };

    export let audio = "";
    export let onUse = () => {};

    function useTheme(value) {
        theme = value;
        onThemeChange(value);
    }

    function useBackgroundImage(slug) {
        background.backgroundImage = slug;
    }

    function updateOpacity(value) {
        if (value === "") return;
        background.backgroundImageOpacity =
            Math.min(100, Math.max(0, Number(value))) / 100;
    }
</script>

<div class="settings">

    <section class="group background-group">
        <div class="group-title">Background</div>

        <div class="background-controls">
            <label class="color-control">
                <span>Color</span>
                <input type="color" bind:value={background.backgroundColor} />
            </label>

            <div class="image-control">
                <span>Image</span>
                <ImagePicker
                    type="image"
                    value={background.backgroundImage}
                    onUse={useBackgroundImage}
                />
            </div>

            <label class="opacity-control">
                <span>Opacity</span>
                <div class="opacity-inputs">
                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="0.1"
                        value={Number(background.backgroundImageOpacity ?? 1) * 100}
                        oninput={(e) => updateOpacity(e.currentTarget.value)}
                    />
                    <input
                        class="opacity-number"
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={Number(background.backgroundImageOpacity ?? 1) * 100}
                        oninput={(e) => updateOpacity(e.currentTarget.value)}
                    />
                    <span>%</span>
                </div>
            </label>
        </div>
    </section>

    <section class="group audio-group">
        <div class="group-title">Audio</div>
        <AudioPicker
            {audio}
            onUse={(filename) => onUse(filename)}
            onRemove={() => onUse("")}
        />
    </section>

    <section class="group theme-group">
        <div class="group-title">Theme</div>
        <ThemePicker value={theme} onUse={useTheme} />
    </section>

</div>

<style>
    .settings {
        display: grid;
        grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(135px, 165px);
        align-items: stretch;
        width: 100%;
        min-width: 0;
        padding: 9px 12px;
        box-sizing: border-box;
        background: #111827;
        border: 1px solid #2a3446;
        border-radius: 8px;
        color: #cbd5e1;
        font: 13px system-ui, sans-serif;
    }

    .group {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 9px;
        min-width: 0;
        padding: 3px 14px;
        box-sizing: border-box;
    }

    .group:first-child {
        padding-left: 4px;
    }

    .group + .group {
        border-left: 1px solid #334155;
    }

    .group-title {
        color: #64748b;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 1px;
        text-transform: uppercase;
    }

    .background-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
    }

    .color-control,
    .image-control,
    .opacity-control {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        white-space: nowrap;
    }

    .color-control > span,
    .image-control > span,
    .opacity-control > span {
        color: #94a3b8;
        font-size: 12px;
    }

    input[type="color"] {
        width: 36px;
        height: 30px;
        padding: 2px;
        border: 1px solid #334155;
        border-radius: 5px;
        background: #1e293b;
        cursor: pointer;
        flex-shrink: 0;
    }

    .image-control {
        flex: 1 1 auto;
    }

    .image-control :global(*) {
        min-width: 0;
        max-width: 100%;
    }

    .opacity-control {
        flex-shrink: 0;
    }

    .opacity-inputs {
        display: flex;
        align-items: center;
        gap: 5px;
    }

    .opacity-inputs input[type="range"] {
        width: 75px;
    }

    .opacity-number {
        width: 48px;
        height: 30px;
        padding: 4px;
        box-sizing: border-box;
        border: 1px solid #334155;
        border-radius: 5px;
        background: #1e293b;
        color: #e2e8f0;
        font-size: 12px;
        text-align: right;
    }

    .opacity-inputs > span {
        color: #94a3b8;
        font-size: 11px;
    }

    .theme-group {
        padding-right: 2px;
    }

    .theme-group :global(select) {
        width: 100%;
        max-width: 100%;
        min-width: 0;
        box-sizing: border-box;
    }

    @media (max-width: 1250px) {
        .settings {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }

        .theme-group {
            grid-column: 1 / -1;
            border-left: none !important;
            border-top: 1px solid #334155;
            padding: 10px 4px 2px;
        }
    }

    @media (max-width: 750px) {
        .settings {
            grid-template-columns: minmax(0, 1fr);
        }

        .group {
            padding: 10px 4px;
        }

        .group + .group {
            border-left: none;
            border-top: 1px solid #334155;
        }

        .theme-group {
            grid-column: auto;
        }

        .background-controls {
            flex-wrap: wrap;
        }
    }
</style>
