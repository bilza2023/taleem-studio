
<script>
  import { createEventDispatcher } from 'svelte';
  import ImportMedia from '../components/ImportMedia.svelte';

  export let deck;
  const dispatch = createEventDispatcher();

  $: background = deck?.background ?? {
    backgroundColor: '#0c0f18',
    backgroundImage: '',
    backgroundImageOpacity: 0.4
  };

  $: opacityPercent = Math.round((background.backgroundImageOpacity ?? 0.4) * 100);

  function updateBackground(property, value) {
    deck = { ...deck, background: { ...background, [property]: value } };
  }

  function updateOpacity(value) {
    const opacity = Math.max(0, Math.min(100, Number(value) || 0));
    updateBackground('backgroundImageOpacity', opacity / 100);
  }

  function requestBackgroundImage() {
    dispatch('setMode', {
      targetType: 'background',
      meta: { property: 'backgroundImage' }
    });
  }
</script>

<div class="background-panel">
  <div class="panel-heading">
    <div>
      <div class="eyebrow">CANVAS SETTINGS</div>
      <h3>Background</h3>
    </div>
    <span class="panel-icon">◈</span>
  </div>

  <div class="settings">
    <section class="setting">
      <div class="setting-heading">
        <div>
          <strong>Background color</strong>
          <span>Base canvas color</span>
        </div>
        <label class="color-control" for="background-color" style={`--swatch:${background.backgroundColor}`}>
          <input id="background-color" type="color"
            value={background.backgroundColor}
            on:input={(e) => updateBackground('backgroundColor', e.currentTarget.value)} />
        </label>
      </div>
    </section>

    <section class="setting">
      <div class="setting-heading">
        <div>
          <strong>Background image</strong>
          <span>Optional image behind your slides</span>
        </div>
      </div>

      <div class="image-control">
        <ImportMedia
          src={background.backgroundImage}
          label="Choose background image"
          on:request={requestBackgroundImage}
        />
      </div>
    </section>

    <section class="setting opacity-setting">
      <div class="setting-heading">
        <div>
          <strong>Image opacity</strong>
          <span>Adjust image visibility</span>
        </div>
        <div class="opacity-value">{opacityPercent}<small>%</small></div>
      </div>

      <input class="opacity-slider" type="range" min="0" max="100"
        value={opacityPercent}
        on:input={(e) => updateOpacity(e.currentTarget.value)} />

      <div class="range-labels">
        <span>Transparent</span>
        <span>Opaque</span>
      </div>
    </section>
  </div>
</div>

<style>
  .background-panel{width:100%;height:100%;padding:18px 15px;box-sizing:border-box;background:#111827;color:#e2e8f0;font-family:inherit}
  .panel-heading{display:flex;align-items:center;justify-content:space-between;padding:2px 1px 17px;border-bottom:1px solid #29364a}
  .eyebrow{font-size:9px;font-weight:800;letter-spacing:1.5px;color:#71839e;margin-bottom:5px}
  h3{font-size:16px;font-weight:650;margin:0;color:#f1f5f9}
  .panel-icon{font-size:22px;color:#64748b}
  .settings{display:flex;flex-direction:column;gap:0}
  .setting{padding:18px 1px;border-bottom:1px solid #29364a}
  .setting-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .setting-heading>div:first-child{display:flex;flex-direction:column;gap:4px}
  .setting-heading strong{font-size:12px;font-weight:650;color:#dbe4f0}
  .setting-heading span{font-size:10px;color:#7f91aa}
  .color-control{width:36px;height:36px;padding:4px;border:1px solid #40516b;border-radius:8px;background:#1c293b;cursor:pointer;box-sizing:border-box}
  .color-control input{width:100%;height:100%;padding:0;border:0;background:transparent;cursor:pointer}
  .image-control{margin-top:13px;display:flex;justify-content:center}
  .image-control :global(.import-media){width:100%;height:135px;border-radius:8px;border-color:#354760;background:#172337}
  .image-control :global(.import-media:hover){border-color:#60a5fa;background:#1b2b41}
  .opacity-value{font-size:15px;font-weight:700;color:#e2e8f0;background:#1b293b;border:1px solid #354760;border-radius:6px;padding:5px 9px;min-width:35px;text-align:center}
  .opacity-value small{font-size:10px;color:#94a3b8;margin-left:2px}
  .opacity-slider{width:100%;margin:17px 0 5px;accent-color:#60a5fa;cursor:pointer}
  .range-labels{display:flex;justify-content:space-between;color:#71839e;font-size:9px}
</style>
