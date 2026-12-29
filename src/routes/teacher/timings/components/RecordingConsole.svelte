<script>
  import AudioWaveform from "./AudioWaveform.svelte";

  let {
    state: studioState,
    total = 0,
    complete = false,
    assignmentMode = "audio",
    busy = false,
    onPause, onResume, onStop,
    onSave, onDiscard, onDownload,
    onCheck, onStopCheck
  } = $props();

  let audioDuration = $state(0);

  let record = $derived(studioState.mode === "record");
  let retime = $derived(studioState.mode === "retime");
  let idle = $derived(studioState.mode === "idle");
  let stopped = $derived(studioState.status === "stopped");

  let source = $derived(
    studioState.blob ??
    (studioState.activeVersion?.fileName
      ? `/content/audio/${encodeURIComponent(studioState.activeVersion.fileName)}`
      : null)
  );

  let duration = $derived(studioState.duration || audioDuration || 0);
  let progress = $derived(duration > 0 ? studioState.elapsed / duration : 0);

  let label = $derived(
    studioState.checking ? "Checking recording" :
    idle ? (assignmentMode === "audio" ? "Ready to record" : "Select Version to retime") :
    studioState.status === "starting" ? "Starting session..." :
    studioState.status === "paused" ? "Paused" :
    studioState.status === "stopped" ? (record ? "Recording ready" : "Retiming complete") :
    studioState.status === "stopping" ? "Stopping..." :
    record ? "Recording" : "Retiming"
  );

  function formatTime(value) {
    const tenths = Math.max(0, Math.floor((Number(value) || 0) * 10));
    const minutes = Math.floor(tenths / 600);
    const seconds = Math.floor(tenths / 10) % 60;
    return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}.${tenths % 10}`;
  }

  function action(fn) {
    return event => {
      event.currentTarget.blur();
      fn?.();
    };
  }

  $effect(() => {
    source;
    audioDuration = 0;
  });
</script>

<section class="console">

  <div class="console-top">
    <div class="status">
      <span class="dot"
        class:recording={record && studioState.status === "recording"}
        class:retiming={retime && studioState.status === "recording"}
        class:paused={studioState.status === "paused"}></span>

      <strong>{label}</strong>

      {#if retime}
        <span class="version-name">
          {studioState.activeVersion?.title ?? studioState.activeVersion?.slug}
        </span>
      {/if}
    </div>

    {#if stopped && record}
      <span class="unsaved">Unsaved recording</span>
    {/if}
  </div>

  <div class="monitor">
    <div class="clock">{formatTime(studioState.elapsed)}</div>
    <AudioWaveform
      {source}
      {progress}
      height={76}
      onDecoded={value => audioDuration = value}
    />
  </div>

  {#if idle}
    <div class="idle-message">
      <span>Microphone inactive</span>
      <span>
        {assignmentMode === "audio"
          ? "Record a new Version to begin."
          : "Choose an assigned Version from the right panel."}
      </span>
    </div>
  {/if}

  <div class="controls">
    {#if studioState.checking}

      <button onclick={action(onStopCheck)}>■ Stop Playback</button>

    {:else if studioState.status === "recording" || studioState.status === "paused"}

      {#if studioState.status === "recording"}
        <button onclick={action(onPause)}>Ⅱ Pause</button>
      {:else}
        <button onclick={action(onResume)}>▶ Resume</button>
      {/if}

      <button class="stop" onclick={action(onStop)}>■ Stop</button>

    {:else if stopped}

      {#if studioState.blob || studioState.activeVersion}
        <button disabled={busy} onclick={action(onCheck)}>▶ Listen</button>
      {/if}

      {#if record && studioState.blob}
        <button disabled={busy} onclick={action(onDownload)}>↓ Download Audio</button>
      {/if}

      <button class="discard" disabled={busy} onclick={action(onDiscard)}>
        {record ? "Discard" : "Cancel Session"}
      </button>

      <div class="spacer"></div>

      <button class="primary"
        disabled={busy || (record ? !studioState.blob : !complete)}
        onclick={action(onSave)}>
        {busy ? "Saving..." : record ? "Save Version" : "Save Timings"}
      </button>

    {/if}
  </div>

  <div class="console-footer">
    <div class="marks">
      <strong>{studioState.marks.length}</strong> / {total} timing marks
    </div>

    <div class="shortcuts">
      {#if studioState.status === "recording"}
        <span><kbd>↓</kbd> Next mark</span>
        <span><kbd>↑</kbd> Undo</span>
      {:else if studioState.checking}
        <span><kbd>↑</kbd> <kbd>↓</kbd> Seek</span>
      {:else if idle || stopped}
        <span><kbd>↑</kbd> <kbd>↓</kbd> Browse</span>
      {/if}
    </div>
  </div>

  {#if studioState.note}
    <div class="notice" class:complete>{studioState.note}</div>
  {/if}

  {#if studioState.error}
    <div class="error" role="alert">{studioState.error}</div>
  {/if}

</section>

<style>
  .console { background:var(--teacher-surface); border:1px solid var(--teacher-border); border-radius:12px; padding:22px; box-shadow:var(--teacher-shadow); }
  .console-top,.status,.monitor,.controls,.console-footer,.shortcuts,.idle-message { display:flex; align-items:center; gap:12px; }
  .console-top,.console-footer { justify-content:space-between; flex-wrap:wrap; }
  .status { flex-wrap:wrap; }
  .status strong { color:var(--teacher-text); font-size:15px; }
  .version-name { color:var(--teacher-muted); font-size:12px; }
  .dot { width:11px; height:11px; border-radius:50%; background:var(--teacher-muted); }
  .dot.recording { background:#ef4444; animation:pulse 1s infinite; }
  .dot.retiming { background:#20a56e; }
  .dot.paused { background:#e7a53c; }
  @keyframes pulse { 50% { opacity:.35; } }
  .unsaved { background:var(--teacher-amber-soft); color:var(--teacher-amber); border-radius:5px; padding:5px 9px; font-size:11px; }
  .monitor { padding:22px 0; gap:24px; }
  .clock { font-size:clamp(30px,3.5vw,47px); font-family:ui-monospace,monospace; font-weight:750; letter-spacing:-2px; font-variant-numeric:tabular-nums; color:var(--teacher-text); white-space:nowrap; padding-right:24px; border-right:1px solid var(--teacher-border); }
  .idle-message { color:var(--teacher-muted); font-size:12px; flex-wrap:wrap; }
  .idle-message span:first-child { padding:7px 12px; background:var(--teacher-bg); border:1px solid var(--teacher-border); border-radius:6px; }
  .controls { gap:8px; flex-wrap:wrap; }
  .controls:empty { display:none; }
  .spacer { flex:1; }
  button { width:auto; margin:0; padding:9px 14px; border:1px solid var(--teacher-border); border-radius:7px; background:var(--teacher-bg); color:var(--teacher-text); font-size:13px; font-weight:600; cursor:pointer; white-space:nowrap; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .primary { background:#4d5bcc; color:white; border-color:#4d5bcc; }
  .stop,.discard { color:var(--teacher-danger); }
  .console-footer { padding-top:17px; margin-top:17px; border-top:1px solid var(--teacher-border); color:var(--teacher-muted); font-size:12px; }
  .marks strong { color:var(--teacher-accent); }
  .shortcuts { gap:14px; }
  kbd { margin-right:4px; border:1px solid var(--teacher-border); border-radius:4px; background:var(--teacher-bg); color:var(--teacher-text); padding:3px 7px; }
  .notice,.error { padding:10px 12px; margin-top:13px; border-radius:6px; font-size:12px; }
  .notice { background:var(--teacher-amber-soft); color:var(--teacher-amber); }
  .notice.complete { background:var(--teacher-green-soft); color:var(--teacher-green); }
  .error { background:var(--teacher-danger-soft); color:var(--teacher-danger); }
  @media(max-width:600px) { .console { padding:15px; } .monitor { gap:12px; } .clock { padding-right:12px; } }
</style>