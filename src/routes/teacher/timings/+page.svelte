<script>
  import { onMount } from "svelte";
  import { beforeNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
import { extractPresentation } from "$lib/presentation/index.js";
  import StudioHeader from "./components/StudioHeader.svelte";
  import RecordingConsole from "./components/RecordingConsole.svelte";
  import StudioTimeline from "./components/StudioTimeline.svelte";
  import VersionsPanel from "./components/VersionsPanel.svelte";

  import { createStudioSession } from "./js/studioSession.svelte.js";
  import { TimingsApi, loadAudioStudio, loadRetimingStudio } from "./js/timingsApi.js";
  import { buildTimingShell, parseTimingShell } from "./js/timingShell.js";

  const session = createStudioSession();

  let assignmentMode = $derived(page.url.searchParams.get("mode") === "retiming" ? "retiming" : "audio");
  let deckId = $derived(page.url.searchParams.get("deckId") || page.url.searchParams.get("slug") || "");
  let audioId = $derived(page.url.searchParams.get("audioId") || "");

  let data = $state({
    item: null,
    versions: [],
    retimingIds: [],
    template: null,
    templateError: ""
  });

  let loading = $state(true);
  let busy = $state(false);
  let error = $state("");
  let success = $state("");

  let studioState = $derived(session.state);
  let locked = $derived(busy || loading || studioState.mode !== "idle");

  function message(err) {
    return err?.message || "Something went wrong.";
  }

  async function loadStudio() {
    loading = true;
    error = "";

    try {
      if (assignmentMode === "audio" && !deckId) throw new Error("Deck identifier is missing.");
      if (assignmentMode === "retiming" && !audioId) throw new Error("Audio version identifier is missing.");

      const result = assignmentMode === "audio"
        ? await loadAudioStudio(deckId)
        : await loadRetimingStudio(audioId);

      if (!result.item) throw new Error("Assignment not found.");
      if (!result.item.body) throw new Error("The assigned deck has no content.");

      session.loadDeck(result.item.body);
      data = result;
    } catch (err) {
      error = message(err);
    } finally {
      loading = false;
    }
  }

  function canRetime(version) {
    return Boolean(
      version &&
      data.retimingIds.includes(version.slug) &&
      !version.isPrimary &&
      !version.publishedAt
    );
  }

  async function recordNewVersion() {
    if (locked || assignmentMode !== "audio" || !data.item) return;
    error = "";
    success = "";

    try {
      await session.startRecording();
    } catch (err) {
      error = message(err);
    }
  }

  async function retimeVersion(version) {
    if (locked || !canRetime(version)) return;
    error = "";
    success = "";

    try {
      await session.startRetiming(version);
    } catch (err) {
      error = message(err);
    }
  }

  function getTimings(version = null) {
    const template = parseTimingShell(data.template || version?.timings);

    if (!template) throw new Error("No timing shell is available.");
    if (!session.complete || !session.merged) throw new Error("Timing marks are incomplete.");

    return buildTimingShell(template, session.merged);
  }
async function saveVersion() {
  if (!studioState.blob || !data.item) return;

  const timings = session.complete
    ? extractPresentation(session.merged)
    : null;
 console.log("timings" , timings);
 
  const result = await TimingsApi.uploadVersion({
    deckId: data.item.slug,
    title: `Recording ${data.versions.length + 1}`,
    blob: studioState.blob,
    timings
  });

  session.finishSaved();

  success = result?.timingsAccepted
    ? "Audio version saved successfully with timings."
    : "Audio version saved without timings.";

  await loadStudio();
}

  async function saveRetiming() {
    const version = studioState.activeVersion;

    if (!version) throw new Error("No audio version selected.");
    if (!canRetime(version)) throw new Error("This version is not assigned to you for retiming.");

    const timings = getTimings(version);

    await TimingsApi.saveTimings(version.slug, timings);

    session.finishSaved();
    success = "Version timings saved successfully.";

    if (assignmentMode === "retiming") {
      await goto("/teacher");
    } else {
      await loadStudio();
    }
  }

  async function save() {
    if (busy) return;
    busy = true;
    error = "";
    success = "";

    try {
      if (studioState.checking) session.stopCheck();

      if (studioState.mode === "record") {
        await saveVersion();
      } else if (studioState.mode === "retime") {
        await saveRetiming();
      }
    } catch (err) {
      error = message(err);
    } finally {
      busy = false;
    }
  }

  function discard() {
    if (busy) return;

    const question = studioState.mode === "record"
      ? "Discard this unsaved recording?"
      : "Discard these unsaved timing changes?";

    if (!window.confirm(question)) return;

    session.discard();
    error = "";
    success = "";
  }

  function downloadRecording() {
    if (data.item) session.downloadRecording(data.item.slug);
  }

  function handleKey(event) {
    if (!busy && !loading) session.onKey(event);
  }

  function handleBeforeUnload(event) {
    if (!session.hasUnsavedWork && !busy) return;
    event.preventDefault();
    event.returnValue = "";
  }

  beforeNavigate(({ cancel, willUnload }) => {
    if (willUnload) return;

    if (busy) {
      cancel();
      return;
    }

    if (session.hasUnsavedWork && !window.confirm("Leave the studio? Unsaved work will be lost.")) {
      cancel();
    }
  });

  onMount(() => {
    loadStudio();
    return () => session.destroy();
  });
</script>

<svelte:head>
  <title>Timings Studio | Taleem</title>
</svelte:head>

<svelte:window onkeydown={handleKey} onbeforeunload={handleBeforeUnload} />

<div class="studio">
  {#if error}
    <div class="notice error" role="alert">
      <span>{error}</span>
      <button onclick={() => error = ""} aria-label="Dismiss error">×</button>
    </div>
  {/if}

  {#if success}
    <div class="notice success" role="status">
      <span>{success}</span>
      <button onclick={() => success = ""} aria-label="Dismiss message">×</button>
    </div>
  {/if}

  {#if loading && !data.item}
    <div class="loading-state">
      <div class="spinner"></div>
      <h3>Opening Timings Studio</h3>
      <p>Loading your assignment and audio versions...</p>
    </div>
  {:else if !data.item}
    <div class="loading-state">
      <h3>Unable to open assignment</h3>
      <div class="fallback-actions">
        <a href="/teacher">← My Workspace</a>
        <button onclick={loadStudio}>Try Again</button>
      </div>
    </div>
  {:else}
    <div class="studio-grid">
      <main class="studio-main">
        <div class="studio-controls">
          <StudioHeader
            item={data.item}
            {assignmentMode}
            mode={studioState.mode}
            busy={busy || loading}
            onRecord={recordNewVersion}
          />

          {#if data.templateError && !data.template}
            <div class="notice warning">
              {assignmentMode === "audio"
                ? "Timing shell unavailable. Audio can still be recorded."
                : "Timing shell unavailable. Retiming cannot be saved."}
              {data.templateError}
            </div>
          {/if}

          <RecordingConsole
            state={studioState}
            total={session.list.length}
            complete={session.complete}
            {assignmentMode}
            busy={busy || loading}
            onPause={() => session.pause()}
            onResume={() => session.resume()}
            onStop={() => session.stop()}
            onSave={save}
            onDiscard={discard}
            onDownload={downloadRecording}
            onCheck={() => session.startCheck()}
            onStopCheck={() => session.stopCheck()}
          />
        </div>

        <StudioTimeline
          deck={session.deck}
          list={session.list}
          cursor={studioState.cursor}
          marks={studioState.marks}
          onPick={(index) => {
            if (!busy && !loading) session.pick(index);
          }}
        />
      </main>

      <aside class="versions-sidebar" aria-label="Audio versions">
        <VersionsPanel
          versions={data.versions}
          currentVersion={studioState.activeVersion}
          {locked}
          {loading}
          {canRetime}
          onRetime={retimeVersion}
        />
      </aside>
    </div>
  {/if}
</div>

<style>
  .studio { width:100%; min-height:80vh; color:var(--teacher-text,#182234); }
  .studio-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(320px,390px); gap:24px; align-items:start; }
  .studio-main { min-width:0; }

  .studio-controls {
    position:sticky;
    top:var(--teacher-navbar-height,76px);
    z-index:10;
    display:flex;
    flex-direction:column;
    gap:16px;
    padding-bottom:18px;
    background:var(--teacher-bg,#f6f8fc);
  }

  .versions-sidebar {
    position:sticky;
    top:calc(var(--teacher-navbar-height,76px) + 8px);
    min-width:0;
    max-height:calc(100dvh - 108px);
    overflow-y:auto;
    scrollbar-width:thin;
  }

  .notice { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:13px 17px; margin-bottom:16px; border:1px solid; border-radius:9px; font-size:13px; line-height:1.6; }
  .notice.error { background:var(--teacher-danger-soft,#fef2f2); color:var(--teacher-danger,#b91c1c); border-color:#dc262644; }
  .notice.success { background:var(--teacher-green-soft,#ecfdf5); color:var(--teacher-green,#047857); border-color:#05966944; }
  .notice.warning { background:var(--teacher-amber-soft,#fffbeb); color:var(--teacher-amber,#a16207); border-color:#d9770644; margin:0; }
  .notice button { border:0; background:transparent; color:inherit; cursor:pointer; font-size:20px; padding:0 4px; margin:0; width:auto; }

  .loading-state { min-height:60vh; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; text-align:center; }
  .loading-state h3 { margin:0; }
  .loading-state p { color:var(--teacher-muted,#64748b); font-size:14px; }
  .spinner { width:32px; height:32px; border:3px solid var(--teacher-border,#e2e8f0); border-top-color:var(--teacher-accent,#6366f1); border-radius:50%; animation:spin .8s linear infinite; }
  .fallback-actions { display:flex; align-items:center; gap:20px; }

  @keyframes spin { to { transform:rotate(360deg); } }

  @media(max-width:1200px) {
    .studio-grid { grid-template-columns:minmax(0,1fr) 310px; gap:16px; }
  }

  @media(max-width:950px) {
    .studio-grid { grid-template-columns:1fr; }
    .versions-sidebar { position:static; max-height:none; }
  }

  @media(max-width:600px) {
    .studio-controls { position:static; }
  }
</style>