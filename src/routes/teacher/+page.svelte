<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  import WorkSummary from "./components/WorkSummary.svelte";
  import AssignedDecks from "./components/AssignedDecks.svelte";
  import AssignedAudios from "./components/AssignedAudios.svelte";
  import AssignedRetimings from "./components/AssignedRetimings.svelte";
  import RightPanel from "./components/RightPanel.svelte";
  import ConfirmDialog from "./components/ConfirmDialog.svelte";

  import { TeacherApi, loadTeacherWork } from "./js/teacherApi.js";

  // WORKSPACE STATE

  let work = $state({
    AssignedDecks: [],
    AssignedAudios: [],
    AssignedRetimings: []
  });

  let active = $state("AssignedDecks");
  let loading = $state(true);
  let busy = $state(false);
  let error = $state("");
  let success = $state("");
  let teacherName = $state("Teacher");

  let selectedDeck = $state(null);
  let confirmation = $state(false);

  let versionsDeck = $state(null);
  let versions = $state([]);
  let versionsLoading = $state(false);
  let versionsError = $state("");
  let versionRequest = 0;

  let outstanding = $derived(
    work.AssignedDecks.filter(d => !d.submittedAt).length +
    work.AssignedAudios.length +
    work.AssignedRetimings.length
  );

  let dateLabel = $state("");
  let greeting = $state("Welcome");

  // LOAD WORKSPACE

  async function refresh() {
    loading = true;
    error = "";

    try {
      work = await loadTeacherWork();
    } catch (err) {
      error = err.message || "Unable to load your assignments.";
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    const email = localStorage.getItem("taleem-admin-email") || "";
    const name = email.split("@")[0].replace(/[._-]/g, " ");

    if (name) teacherName = name.charAt(0).toUpperCase() + name.slice(1);

    const now = new Date();
    const hour = now.getHours();

    greeting = hour < 12 ? "Good morning" :
      hour < 17 ? "Good afternoon" : "Good evening";

    dateLabel = now.toLocaleDateString(undefined, {
      weekday:"long", day:"numeric", month:"long", year:"numeric"
    });

    refresh();
  });

  // EXISTING EDITOR AND TIMINGS ROUTES

  function openEditor(deck) {
    const params = new URLSearchParams({
      slug: deck.slug,
      deckId: deck.slug
    });

    goto(`/teacher/editor?${params}`);
  }

  function recordAudio(deck) {
    const params = new URLSearchParams({
      mode: "audio",
      slug: deck.slug,
      deckId: deck.slug
    });

    goto(`/teacher/timings?${params}`);
  }

  function openRetiming(version) {
    const params = new URLSearchParams({
      mode: "retiming",
      slug: version.librarySlug,
      deckId: version.librarySlug,
      audioId: version.slug
    });

    goto(`/teacher/timings?${params}`);
  }

  // DECK SUBMISSION

  function askSubmit(deck) {
    selectedDeck = deck;
    confirmation = true;
  }

  function closeConfirmation() {
    if (busy) return;
    selectedDeck = null;
    confirmation = false;
  }

  async function submitDeck() {
    if (!selectedDeck || busy) return;

    busy = true;
    error = "";
    success = "";

    try {
      await TeacherApi.markDeckReady(selectedDeck.slug);

      success = `"${selectedDeck.title}" submitted successfully for review.`;

      await refresh();

    } catch (err) {
      error = err.message || "Unable to submit deck.";

    } finally {
      busy = false;
      confirmation = false;
      selectedDeck = null;
    }
  }

  // AUDIO VERSION PANEL

  async function showVersions(deck) {
    versionsDeck = deck;
    versions = [];
    versionsError = "";
    versionsLoading = true;

    const request = ++versionRequest;

    try {
      const result = await TeacherApi.getVersions(deck.slug);

      if (request !== versionRequest) return;

      versions = result ?? [];

    } catch (err) {
      if (request === versionRequest)
        versionsError = err.message || "Unable to load versions.";

    } finally {
      if (request === versionRequest) versionsLoading = false;
    }
  }

  function closeVersions() {
    versionRequest++;
    versionsDeck = null;
    versions = [];
    versionsLoading = false;
    versionsError = "";
  }

  function formatDate(value) {
    return value ? new Date(value).toLocaleString() : "—";
  }
</script>

<svelte:head>
  <title>My Workspace | Taleem Teacher</title>
</svelte:head>

<div class="workspace">

  <header class="welcome">
    <div class="welcome-content">
      <span class="date">{dateLabel}</span>
      <h1>{greeting}, {teacherName}.</h1>

      {#if loading}
        <p>Getting your workspace ready...</p>
      {:else if outstanding > 0}
        <p>You have <strong>{outstanding} active assignments</strong> in your production workspace.</p>
      {:else}
        <p>You have no outstanding assignments.</p>
      {/if}
    </div>

    <button class="refresh" onclick={refresh} disabled={loading || busy}>
      {loading ? "Refreshing..." : "↻ Refresh workspace"}
    </button>
  </header>

  {#if error}
    <div class="message error" role="alert">
      <span>{error}</span>
      <button onclick={() => error = ""} aria-label="Dismiss error">×</button>
    </div>
  {/if}

  {#if success}
    <div class="message success">
      <span>✓ {success}</span>
      <button onclick={() => success = ""} aria-label="Dismiss message">×</button>
    </div>
  {/if}

  <section class="overview">
    <div class="section-heading">
      <h2>My Production</h2>
    </div>

    <WorkSummary
      AssignedDecks={work.AssignedDecks}
      AssignedAudios={work.AssignedAudios}
      AssignedRetimings={work.AssignedRetimings}
      {active}
      onSelect={value => active = value}
    />
  </section>

  <section class="assignments">

    {#if loading}

      <div class="loading">
        <div class="spinner"></div>
        Loading assignments...
      </div>

    {:else if active === "AssignedDecks"}

      <AssignedDecks
        items={work.AssignedDecks}
        {busy}
        onEdit={openEditor}
        onSubmit={askSubmit}
      />

    {:else if active === "AssignedAudios"}

      <AssignedAudios
        items={work.AssignedAudios}
        {busy}
        onRecord={recordAudio}
        onVersions={showVersions}
      />

    {:else if active === "AssignedRetimings"}

      <AssignedRetimings
        items={work.AssignedRetimings}
        {busy}
        onRetime={openRetiming}
      />

    {/if}

  </section>

</div>

<ConfirmDialog
  open={confirmation}
  title="Submit Deck for Review"
  message={`Submit "${selectedDeck?.title ?? ""}" to Super? You will not be able to edit the deck while it is awaiting review.`}
  confirmLabel="Submit Deck"
  {busy}
  onConfirm={submitDeck}
  onClose={closeConfirmation}
/>

<RightPanel
  open={Boolean(versionsDeck)}
  title="Audio Versions"
  width="620px"
  onClose={closeVersions}
>

  {#if versionsDeck}

    <div class="version-heading">
      <h2>{versionsDeck.title}</h2>
      <p>{versionsDeck.slug}</p>
    </div>

    {#if versionsLoading}

      <div class="loading">Loading versions...</div>

    {:else if versionsError}

      <div class="message error">{versionsError}</div>

    {:else}

      <div class="versions">
        {#each versions as version (version.slug)}
          <article class="version-card">

            <div class="version-top">
              <div class="version-icon">♫</div>

              <div class="version-title">
                <strong>{version.title || version.slug}</strong>
                <small>{version.slug}</small>
              </div>

              {#if version.viewedAt}
                <span class="badge green">Viewed</span>
              {:else}
                <span class="badge amber">Awaiting review</span>
              {/if}
            </div>

            {#if version.fileName}
              <audio controls preload="none"
                src={`/content/audio/${encodeURIComponent(version.fileName)}`}>
                <track kind="captions" />
              </audio>
            {/if}

            <div class="version-meta">
              <span>Uploaded: {formatDate(version.createdAt)}</span>

              {#if versionsDeck.primaryAudioSlug === version.slug}
                <span class="badge green">Primary</span>
              {/if}
            </div>

            {#if version.remarks}
              <div class="remarks">
                <strong>Review Remarks</strong>
                <p>{version.remarks}</p>
              </div>
            {/if}

          </article>
        {:else}

          <div class="empty">
            <span>♫</span>
            <h3>No audio versions yet</h3>
            <p>Accessible recordings will appear here.</p>
          </div>

        {/each}
      </div>

    {/if}
  {/if}

  {#snippet footer()}
    <div class="panel-actions">
      <button class="secondary" onclick={closeVersions}>Close</button>

      <button class="primary" onclick={() => {
        const deck = versionsDeck;
        closeVersions();
        if (deck) recordAudio(deck);
      }}>
        Record New Version ↗
      </button>
    </div>
  {/snippet}

</RightPanel>

<style>
  .workspace { display:flex; flex-direction:column; gap:29px; }

  .welcome {
    display:flex; align-items:flex-end; justify-content:space-between;
    gap:20px; padding:6px 0 3px;
  }

  .date { display:block; color:var(--teacher-muted); font-size:13px; margin-bottom:8px; }

  h1 {
    color:var(--teacher-text); font-size:34px; font-weight:750;
    letter-spacing:-1.2px; margin:0 0 9px; line-height:1.2;
  }

  .welcome p { color:var(--teacher-muted); font-size:14px; margin:0; }
  .welcome p strong { color:var(--teacher-text); font-weight:650; }

  .section-heading { margin-bottom:15px; }
  .section-heading h2 { margin:0; color:var(--teacher-text); font-size:17px; font-weight:700; }

  button {
    width:auto; margin:0; padding:10px 15px;
    border:1px solid var(--teacher-border); border-radius:7px;
    color:var(--teacher-text); background:var(--teacher-surface);
    font-size:12px; font-weight:600; cursor:pointer;
  }

  button:hover:not(:disabled) { border-color:var(--teacher-accent); }
  button:disabled { opacity:.5; cursor:not-allowed; }
  .refresh { white-space:nowrap; }

  .message {
    display:flex; justify-content:space-between; align-items:center;
    gap:15px; padding:12px 16px; border-radius:8px; font-size:13px;
  }

  .message button {
    margin:0; padding:0 6px; border:0; background:transparent;
    color:inherit; font-size:21px;
  }

  .error { background:var(--teacher-danger-soft); color:var(--teacher-danger); }
  .success { background:var(--teacher-green-soft); color:var(--teacher-green); }

  .loading {
    display:flex; align-items:center; justify-content:center;
    gap:13px; padding:45px; color:var(--teacher-muted);
    background:var(--teacher-surface); border:1px solid var(--teacher-border);
    border-radius:12px; font-size:13px;
  }

  .spinner {
    width:23px; height:23px; border:2px solid var(--teacher-border);
    border-top-color:var(--teacher-accent); border-radius:50%;
    animation:spin .8s linear infinite;
  }

  @keyframes spin { to { transform:rotate(360deg); } }

  .version-heading { margin-bottom:23px; }
  .version-heading h2 { font-size:21px; color:var(--teacher-text); margin:0 0 6px; }
  .version-heading p { font-size:12px; color:var(--teacher-muted); margin:0; }

  .versions { display:flex; flex-direction:column; gap:14px; }

  .version-card {
    padding:18px; border:1px solid var(--teacher-border);
    border-radius:10px; background:var(--teacher-bg);
  }

  .version-top { display:flex; align-items:center; gap:12px; margin-bottom:16px; }

  .version-icon {
    display:grid; place-items:center; width:39px; height:39px;
    border-radius:9px; background:var(--teacher-green-soft);
    color:var(--teacher-green); font-size:22px; flex-shrink:0;
  }

  .version-title { flex:1; min-width:0; overflow-wrap:anywhere; }
  .version-title strong { color:var(--teacher-text); font-size:13px; }
  small { display:block; color:var(--teacher-muted); font-size:11px; margin-top:4px; }

  audio { width:100%; height:40px; margin-bottom:12px; }

  .version-meta {
    display:flex; align-items:center; justify-content:space-between;
    gap:10px; font-size:11px; color:var(--teacher-muted);
  }

  .badge { padding:5px 8px; border-radius:5px; font-size:10px; font-weight:600; white-space:nowrap; }
  .green { background:var(--teacher-green-soft); color:var(--teacher-green); }
  .amber { background:var(--teacher-amber-soft); color:var(--teacher-amber); }

  .remarks { margin-top:15px; padding-top:15px; border-top:1px solid var(--teacher-border); }
  .remarks strong { font-size:12px; color:var(--teacher-text); }
  .remarks p { margin:7px 0 0; font-size:13px; color:var(--teacher-muted); white-space:pre-wrap; }

  .panel-actions { display:flex; justify-content:flex-end; gap:10px; }
  .primary { background:#4d5bcc; border-color:#4d5bcc; color:white; }
  .secondary { background:var(--teacher-bg); color:var(--teacher-text); }

  .empty { padding:45px 20px; text-align:center; color:var(--teacher-muted); }
  .empty span { font-size:35px; }
  .empty h3 { color:var(--teacher-text); font-size:16px; margin:12px 0 5px; }
  .empty p { font-size:13px; margin:0; }

  @media(max-width:768px) {
    .welcome { align-items:flex-start; flex-direction:column; }
    h1 { font-size:28px; }
    .workspace { gap:22px; }
  }
</style>