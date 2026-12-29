<script>
  import { onDestroy } from "svelte";
  import AudioWaveform from "./AudioWaveform.svelte";

  let {
    versions = [],
    currentVersion = null,
    locked = false,
    loading = false,
    error = "",
    canRetime = () => false,
    onPreview,
    onRetime
  } = $props();

  let player = null;
  let activeSlug = $state("");
  let playing = $state(false);
  let elapsed = $state(0);
  let durations = $state({});
  let playbackError = $state("");

  function formatTime(value) {
    const t = Math.floor(Number(value) || 0);

    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2,"0")}`;
  }

  function audioUrl(version) {
    return version.fileName
      ? `/content/audio/${encodeURIComponent(version.fileName)}`
      : null;
  }

  function stopAudio() {
    if (player) {
      player.pause();
      player.onended = null;
      player.ontimeupdate = null;
      player.onloadedmetadata = null;
      player.onerror = null;
      player.removeAttribute("src");
      player.load();
      player = null;
    }

    activeSlug = "";
    playing = false;
    elapsed = 0;
  }

  async function listen(version) {
    if (locked || !version.fileName) return;

    playbackError = "";

    if (activeSlug === version.slug && player) {
      try {
        if (playing) {
          player.pause();
          playing = false;
        } else {
          await player.play();
          playing = true;
        }
      } catch (err) {
        playbackError = err.message;
      }

      return;
    }

    stopAudio();

    activeSlug = version.slug;

    const audio = new Audio(audioUrl(version));
    player = audio;

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration))
        durations = { ...durations, [version.slug]:audio.duration };
    };

    audio.ontimeupdate = () => {
      if (player === audio) elapsed = audio.currentTime;
    };

    audio.onended = () => {
      if (player === audio) playing = false;
    };

    audio.onerror = () => {
      if (player === audio) {
        playbackError = "Unable to play recording.";
        playing = false;
      }
    };

    try {
      await audio.play();

      if (player === audio) playing = true;
      else audio.pause();

    } catch (err) {
      if (player === audio) {
        playbackError = err.message;
        playing = false;
      }
    }
  }

  function selectRetime(version) {
    stopAudio();
    onRetime?.(version);
  }

  function selectPreview(version) {
    stopAudio();
    onPreview?.(version);
  }

  $effect(() => {
    if (locked) stopAudio();
  });

  onDestroy(stopAudio);
</script>

<aside class="versions-panel">
  <header>
    <h2>Audio Versions</h2>
    <p>{versions.length} saved versions</p>
  </header>

  {#if loading}
    <div class="empty">Loading Versions...</div>
  {:else if versions.length === 0}
    <div class="empty">
      <div class="empty-icon">♫</div>
      <strong>No Versions yet</strong>
      <p>Your saved recordings will appear here.</p>
    </div>
  {/if}

  {#each versions as version (version.slug)}
    <article class="version"
      class:selected={currentVersion?.slug === version.slug}>

      <div class="version-top">
        <div class="identity">
          <strong>{version.title || version.slug}</strong>
          <small>{version.createdAt ? new Date(version.createdAt).toLocaleDateString() : ""}</small>
        </div>

        {#if version.isPrimary}
          <span class="badge green">Primary</span>
        {:else if version.timings}
          <span class="badge green">Timings saved</span>
        {:else}
          <span class="badge amber">Timings incomplete</span>
        {/if}
      </div>

      <div class="audio">
        <button class="listen" disabled={locked || !version.fileName}
          onclick={() => listen(version)}>
          {activeSlug === version.slug && playing ? "Ⅱ Pause" : "▶ Listen"}
        </button>

        <AudioWaveform
          source={audioUrl(version)}
          height={36}
          bars={55}
          progress={activeSlug === version.slug
            ? elapsed / (durations[version.slug] || 1)
            : 0}
          onDecoded={value => durations = {
            ...durations, [version.slug]:value
          }}
        />

        <small class="duration">
          {formatTime(activeSlug === version.slug ? elapsed : durations[version.slug])}
        </small>
      </div>

      <div class="actions">
        <button disabled={locked || !version.timings || !onPreview}
          onclick={() => selectPreview(version)}>
          ◉ Preview
        </button>

        <button class="retime"
          disabled={locked || !canRetime(version)}
          onclick={() => selectRetime(version)}>
          ◷ Retime
        </button>
      </div>

      {#if version.remarks}
        <div class="remarks">
          <strong>Remarks</strong>
          <p>{version.remarks}</p>
        </div>
      {/if}

    </article>
  {/each}

  {#if error || playbackError}
    <p class="error" role="alert">{error || playbackError}</p>
  {/if}

</aside>

<style>
  .versions-panel { display:flex; flex-direction:column; gap:14px; min-width:0; }
  header { margin-bottom:4px; }
  h2 { margin:0 0 5px; font-size:20px; font-weight:750; color:var(--teacher-text); }
  p { margin:0; color:var(--teacher-muted); font-size:12px; }
  .version { display:flex; flex-direction:column; gap:13px; padding:16px; border:1px solid var(--teacher-border); border-radius:10px; background:var(--teacher-surface); box-shadow:var(--teacher-shadow); }
  .version.selected { border-color:var(--teacher-accent); box-shadow:0 0 0 1px var(--teacher-accent); }
  .version-top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
  .identity { min-width:0; overflow-wrap:anywhere; }
  .identity strong { color:var(--teacher-text); font-size:15px; font-weight:700; }
  small { display:block; color:var(--teacher-muted); font-size:11px; margin-top:3px; }
  .badge { font-size:10px; padding:5px 7px; border-radius:5px; white-space:nowrap; font-weight:600; }
  .green { background:var(--teacher-green-soft); color:var(--teacher-green); }
  .amber { background:var(--teacher-amber-soft); color:var(--teacher-amber); }
  .audio { display:flex; align-items:center; gap:8px; padding:7px; background:var(--teacher-bg); border-radius:25px; }
  .duration { font-family:ui-monospace,monospace; font-size:11px; white-space:nowrap; }
  .actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  button { width:auto; margin:0; padding:8px 12px; background:var(--teacher-surface); color:var(--teacher-text); border:1px solid var(--teacher-border); border-radius:6px; font-weight:600; font-size:12px; white-space:nowrap; cursor:pointer; }
  .listen { font-size:11px; border-radius:25px; }
  .retime { border-color:var(--teacher-accent); color:var(--teacher-accent); }
  button:disabled { opacity:.4; cursor:not-allowed; }
  .remarks { border-top:1px solid var(--teacher-border); padding-top:10px; }
  .remarks strong { display:block; color:var(--teacher-muted); font-size:11px; margin-bottom:5px; }
  .empty { text-align:center; background:var(--teacher-surface); padding:30px 15px; border:1px solid var(--teacher-border); border-radius:12px; color:var(--teacher-muted); font-size:13px; }
  .empty-icon { font-size:28px; margin-bottom:8px; opacity:.65; }
  .empty p { margin-top:8px; }
  .error { padding:10px 12px; border-radius:6px; background:var(--teacher-danger-soft); color:var(--teacher-danger); }
</style>