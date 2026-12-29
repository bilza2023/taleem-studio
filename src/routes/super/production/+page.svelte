<script>
  import { onMount } from "svelte";

  import RightPanel from "../components/RightPanel.svelte";
  import ConfirmDialog from "../components/ConfirmDialog.svelte";

  import ProductionOverview from "./components/ProductionOverview.svelte";
  import ReviewQueue from "./components/ReviewQueue.svelte";
  import DeckWorklist from "./components/DeckWorklist.svelte";
  import AudioWorklist from "./components/AudioWorklist.svelte";
  import RetimingWorklist from "./components/RetimingWorklist.svelte";
  import PublicationWorklist from "./components/PublicationWorklist.svelte";
  import AssignmentForm from "./components/AssignmentForm.svelte";
  import DeckReview from "./components/DeckReview.svelte";
  import VersionReview from "./components/VersionReview.svelte";
  import PublicationReview from "./components/PublicationReview.svelte";

  import { ProductionApi, loadProduction } from "./js/productionApi.js";

  import {
    buildProductionViews,
    ProductionTab,
    WorkKind,
    ReviewKind
  } from "./js/productionViews.js";

  // WORKSPACE STATE

  let data = $state({
    courses: [], groups: [], teachers: [], decks: [], versions: []
  });

  let views = $derived(buildProductionViews(data));

  let tab = $state(ProductionTab.OVERVIEW);
  let loading = $state(true);
  let busy = $state(false);
  let error = $state("");
  let success = $state("");

  const tabs = [
    { key: ProductionTab.OVERVIEW, label: "Overview" },
    { key: ProductionTab.DECKS, label: "Decks" },
    { key: ProductionTab.AUDIO, label: "Audio" },
    { key: ProductionTab.RETIMING, label: "Retiming" },
    { key: ProductionTab.PUBLICATION, label: "Publication" }
  ];

  // RIGHT PANEL STATE

  let panel = $state("");
  let panelKey = $state(0);
  let panelLoading = $state(false);
  let panelError = $state("");
  let previewError = $state("");

  let assignmentKind = $state(WorkKind.DECK);
  let initialIds = $state([]);
  let reassigningDeck = $state(null);

  let selectedDeck = $state(null);
  let selectedVersion = $state(null);
  let previewDeck = $state(null);
  let confirmation = $state(null);

  let assignmentTitle = $derived(
    assignmentKind === WorkKind.AUDIO ? "Assign Audio" :
    assignmentKind === WorkKind.RETIMING ? "Assign Retiming" :
    "Assign Decks"
  );

  let panelTitle = $derived(
    panel === "assignment" ? assignmentTitle :
    panel === "reassign" ? "Reassign Deck" :
    panel === "deck" ? "Deck Review" :
    panel === "version" ? "Version Review" :
    panel === "publication" ? "Publication Review" : ""
  );

  let assignmentItems = $derived(
    panel === "reassign" ? (reassigningDeck ? [reassigningDeck] : []) :
    assignmentKind === WorkKind.AUDIO ? views.AvailableAudios :
    assignmentKind === WorkKind.RETIMING ? views.AvailableRetimings :
    views.AvailableDecks
  );

  let assignmentTeachers = $derived(
    panel === "reassign"
      ? data.teachers.filter(t => t.id !== reassigningDeck?.deckAssignedToId)
      : data.teachers
  );

  // LOAD DATA

  async function refresh() {
    loading = true;
    error = "";

    try {
      data = await loadProduction();
      return true;
    } catch (err) {
      error = err.message || "Unable to load production workspace.";
      return false;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    refresh();
  });

  // PANEL MANAGEMENT

  function resetPanel() {
    panelKey++;
    panelError = "";
    previewError = "";
    panelLoading = false;
    selectedDeck = null;
    selectedVersion = null;
    previewDeck = null;
    reassigningDeck = null;
    initialIds = [];
  }

  function closePanel() {
    if (busy) return;
    panel = "";
    resetPanel();
  }

  function openAssignment(kind, ids = []) {
    if (busy) return;
    resetPanel();

    assignmentKind = kind;
    initialIds = [...ids];
    panel = "assignment";
  }

  function openReassign(deck) {
    if (busy) return;
    resetPanel();

    assignmentKind = WorkKind.DECK;
    reassigningDeck = deck;
    initialIds = [deck.slug];
    panel = "reassign";
  }

  // SHARED MUTATION HANDLER

  async function mutate(action, message, close = true, after = null) {
    if (busy) return;

    busy = true;
    error = "";
    panelError = "";
    success = "";

    try {
      const result = await action();

      success = message;

      if (close && panel) {
        panel = "";
        resetPanel();
      }

      if (after) await after(result);

      await refresh();
      return result;

    } catch (err) {
      const message = err.message || "Operation failed.";

      if (panel) panelError = message;
      else error = message;

    } finally {
      busy = false;
    }
  }

  // ASSIGNMENT OPERATIONS

  async function saveAssignment({ teacherId, ids, showExistingVersions }) {
    if (panel === "reassign") {
      const deck = reassigningDeck;

      if (!deck || ids.length !== 1 || ids[0] !== deck.slug) {
        panelError = "Select the deck to reassign.";
        return;
      }

      await mutate(
        () => ProductionApi.reassignDeck(
          deck.deckAssignedToId,
          teacherId,
          deck.slug
        ),
        "Deck reassigned successfully."
      );

      return;
    }

    if (assignmentKind === WorkKind.DECK) {
      await mutate(
        () => ProductionApi.assignDeck(teacherId, ids),
        `${ids.length} deck(s) assigned successfully.`
      );
    }

    else if (assignmentKind === WorkKind.AUDIO) {
      await mutate(
        () => ProductionApi.assignAudio(
          teacherId, ids, showExistingVersions
        ),
        `${ids.length} audio assignment(s) created.`
      );
    }

    else if (assignmentKind === WorkKind.RETIMING) {
      await mutate(
        () => ProductionApi.assignRetiming(teacherId, ids),
        `${ids.length} retiming assignment(s) created.`
      );
    }
  }

  // CONFIRMATION MANAGEMENT

  function ask(title, message, confirmLabel, action, danger = false) {
    if (busy) return;

    confirmation = {
      title, message, confirmLabel, action, danger
    };
  }

  async function confirmAction() {
    if (!confirmation || busy) return;

    const action = confirmation.action;

    try {
      await action();
    } finally {
      confirmation = null;
    }
  }

  function cancelConfirmation() {
    if (!busy) confirmation = null;
  }

  // REMOVE ASSIGNMENTS

  function unassignDeck(deck) {
    ask(
      "Unassign Deck",
      `Remove the assignment of "${deck.title}" from ${deck.deckTeacherName}?`,
      "Unassign",
      () => mutate(
        () => ProductionApi.unassignDeck(deck.deckAssignedToId, deck.slug),
        "Deck assignment removed."
      ),
      true
    );
  }

  function unassignAudio(deck) {
    ask(
      "Unassign Audio",
      `Remove the audio assignment for "${deck.title}"?`,
      "Unassign",
      () => mutate(
        () => ProductionApi.unassignAudio(deck.audioAssignedToId, deck.slug),
        "Audio assignment removed."
      ),
      true
    );
  }

  function unassignRetiming(version) {
    ask(
      "Unassign Retiming",
      `Remove the retiming assignment for "${version.slug}"?`,
      "Unassign",
      () => mutate(
        () => ProductionApi.unassignRetiming(
          version.retimingAssignedToId, version.slug
        ),
        "Retiming assignment removed."
      ),
      true
    );
  }

  // FREEZE / UNFREEZE

  function freezeDeck(deck) {
    ask(
      "Freeze Deck",
      `Freeze "${deck.title}" and make it available for audio production?`,
      "Freeze Deck",
      () => mutate(
        () => ProductionApi.freeze(deck.slug),
        "Deck frozen successfully."
      )
    );
  }

  function unfreezeDeck(deck) {
    ask(
      "Unfreeze Deck",
      `Unfreeze "${deck.title}"? The server will check its existing audio dependencies.`,
      "Unfreeze",
      () => mutate(async () => {
        const result = await ProductionApi.unfreeze(deck.slug);

        if (result?.unfrozen === false) {
          const blockers = [];

          if (Array.isArray(result.Versions)
            ? result.Versions.length : result.Versions) {
            blockers.push("existing audio versions");
          }

          if (result.primaryAudioSlug) blockers.push("primary audio");
          if (result.audioAssignedToId) blockers.push("audio assignment");
          if (result.bodyAudio) blockers.push("audio in deck body");
          if (result.status) blockers.push(`status: ${result.status}`);

          throw new Error(
            `Deck cannot be unfrozen.${blockers.length ? ` Dependencies: ${blockers.join(", ")}.` : ""}`
          );
        }

        return result;
      }, "Deck unfrozen successfully."),
      true
    );
  }

  // DECK REVIEW

  async function openDeckReview(deck) {
    if (busy) return;
    resetPanel();

    panel = "deck";
    panelLoading = true;

    const key = panelKey;

    try {
      const result = await ProductionApi.reviewDeck(deck.slug);

      if (key !== panelKey) return;

      if (!result) throw new Error("Deck is no longer awaiting review.");

      selectedDeck = { ...deck, ...result };

    } catch (err) {
      if (key === panelKey) panelError = err.message;

    } finally {
      if (key === panelKey) panelLoading = false;
    }
  }

  function acceptDeck(deck) {
    ask(
      "Accept and Freeze Deck",
      `Accept "${deck.title}", close its assignment and freeze it for audio production?`,
      "Accept & Freeze",
      () => mutate(
        () => ProductionApi.acceptDeck(deck.slug),
        "Deck accepted and frozen."
      )
    );
  }

  function sendBackDeck(deck) {
    ask(
      "Send Deck Back",
      `Return "${deck.title}" to the assigned teacher for corrections?`,
      "Send Back",
      () => mutate(
        () => ProductionApi.sendBackDeck(deck.slug),
        "Deck returned to its teacher."
      )
    );
  }

  // VERSION REVIEW

  async function openVersionReview(version, target = "version") {
    if (busy) return;
    resetPanel();

    panel = target;
    panelLoading = true;

    const key = panelKey;

    try {
      const [details, preview] = await Promise.allSettled([
        ProductionApi.getVersion(version.slug),
        ProductionApi.prepareForReview(version.librarySlug, version.slug)
      ]);

      if (key !== panelKey) return;

      if (details.status === "rejected") {
        throw details.reason;
      }

      if (!details.value) throw new Error("Version not found.");

      selectedVersion = {
        ...version,
        ...details.value
      };

      if (preview.status === "fulfilled") {
        previewDeck = preview.value;
      } else {
        previewError = preview.reason?.message || "Version preview unavailable.";
      }

    } catch (err) {
      if (key === panelKey) panelError = err.message || "Unable to load version.";

    } finally {
      if (key === panelKey) panelLoading = false;
    }
  }

  function openPublication(version) {
    return openVersionReview(version, "publication");
  }

  function markVersionViewed(version, remarks) {
    return mutate(
      () => ProductionApi.markVersionViewed(version.slug, remarks),
      "Version review saved.",
      false,
      result => {
        selectedVersion = { ...selectedVersion, ...result };
      }
    );
  }

  function deleteVersion(version) {
    ask(
      "Delete Audio Version",
      `Permanently delete "${version.slug}" and its audio recording?`,
      "Delete Version",
      () => mutate(
        () => ProductionApi.deleteVersion(version.slug),
        "Audio version deleted."
      ),
      true
    );
  }

  // PUBLICATION

  function publishVersion(version) {
    ask(
      "Publish Version",
      `Publish "${version.slug}" as the primary audio version of this deck?`,
      "Publish",
      () => mutate(
        () => ProductionApi.publish(version.librarySlug, version.slug),
        "Version published successfully."
      )
    );
  }

  // OVERVIEW REVIEW QUEUE

  function reviewQueueItem(row) {
    if (row.kind === ReviewKind.DECK) {
      return openDeckReview(row.deck);
    }

    if (row.kind === ReviewKind.VERSION) {
      return openVersionReview(row.version);
    }

    if (row.kind === ReviewKind.PUBLICATION) {
      return openPublication(row.version);
    }
  }
</script>

<svelte:head>
  <title>Production | Taleem Super</title>
</svelte:head>

<div class="workspace">
  <header class="workspace-header">
    <div>
      <h1>Production</h1>
      <p>Manage content development, audio, retiming and publication.</p>
    </div>

    <button class="refresh" onclick={refresh} disabled={loading || busy}>
      {loading ? "Loading..." : "↻ Refresh"}
    </button>
  </header>

  <nav class="workspace-tabs" aria-label="Production workspace">
    {#each tabs as item}
      <button class:active={tab === item.key}
        onclick={() => tab = item.key}>
        {item.label}
      </button>
    {/each}
  </nav>

  {#if error}
    <div class="message error" role="alert">
      <span>{error}</span>
      <button onclick={() => error = ""} aria-label="Dismiss error">×</button>
    </div>
  {/if}

  {#if success}
    <div class="message success">
      <span>{success}</span>
      <button onclick={() => success = ""} aria-label="Dismiss message">×</button>
    </div>
  {/if}

  {#if loading && !data.courses.length}
    <div class="loading">Loading production workspace...</div>

  {:else if tab === ProductionTab.OVERVIEW}

    <ProductionOverview
      counts={views.counts}
      onAssign={openAssignment}
      onView={value => tab = value}
    />

    <div class="review-queue">
      <ReviewQueue
        rows={views.ReviewQueue}
        courses={data.courses}
        teachers={data.teachers}
        onReview={reviewQueueItem}
      />
    </div>

  {:else if tab === ProductionTab.DECKS}

    <DeckWorklist
      {views}
      courses={data.courses}
      teachers={data.teachers}
      onAssign={openAssignment}
      onReview={openDeckReview}
      onReassign={openReassign}
      onUnassign={unassignDeck}
      onFreeze={freezeDeck}
      onUnfreeze={unfreezeDeck}
    />

  {:else if tab === ProductionTab.AUDIO}

    <AudioWorklist
      {views}
      courses={data.courses}
      teachers={data.teachers}
      onAssign={openAssignment}
      onUnassign={unassignAudio}
      onReview={version => openVersionReview(version)}
    />

  {:else if tab === ProductionTab.RETIMING}

    <RetimingWorklist
      {views}
      courses={data.courses}
      teachers={data.teachers}
      onAssign={openAssignment}
      onUnassign={unassignRetiming}
      onReview={version => openVersionReview(version)}
    />

  {:else if tab === ProductionTab.PUBLICATION}

    <PublicationWorklist
      {views}
      courses={data.courses}
      onReview={openPublication}
    />

  {/if}
</div>

<RightPanel
  open={Boolean(panel)}
  title={panelTitle}
  width={panel === "assignment" || panel === "reassign" ? "650px" : "850px"}
  onClose={closePanel}
>
  {#key panelKey}

    {#if panel === "assignment" || panel === "reassign"}

      <AssignmentForm
        kind={assignmentKind}
        items={assignmentItems}
        teachers={assignmentTeachers}
        courses={data.courses}
        {initialIds}
        {busy}
        error={panelError}
        onSave={saveAssignment}
      />

    {:else if panel === "deck"}

      <DeckReview
        deck={selectedDeck}
        loading={panelLoading}
        error={panelError}
        {busy}
        onAccept={acceptDeck}
        onSendBack={sendBackDeck}
      />

    {:else if panel === "version"}

      <VersionReview
        version={selectedVersion}
        {previewDeck}
        {previewError}
        {busy}
        loading={panelLoading}
        error={panelError}
        onMarkViewed={markVersionViewed}
        onDelete={deleteVersion}
        onAssignRetiming={version =>
          openAssignment(WorkKind.RETIMING, [version.slug])}
        onPublication={publishVersion}
      />

    {:else if panel === "publication"}

      <PublicationReview
        version={selectedVersion}
        {previewDeck}
        {previewError}
        {busy}
        loading={panelLoading}
        error={panelError}
        onPublish={publishVersion}
      />

    {/if}

    {#if panelError &&
      ((panel === "version" || panel === "publication") && !selectedVersion)}
      <div class="message error">{panelError}</div>
    {/if}

  {/key}

  {#snippet footer()}
    <div class="panel-footer">
      <button onclick={closePanel} disabled={busy}>
        {panel === "assignment" || panel === "reassign" ? "Cancel" : "Close"}
      </button>

      {#if panel === "assignment" || panel === "reassign"}
        <button class="primary" type="submit"
          form="assignment-form" disabled={busy}>
          {busy ? "Saving..." : panel === "reassign" ? "Reassign Deck" : assignmentTitle}
        </button>
      {/if}
    </div>
  {/snippet}
</RightPanel>

<ConfirmDialog
  open={Boolean(confirmation)}
  title={confirmation?.title ?? ""}
  message={confirmation?.message ?? ""}
  confirmLabel={confirmation?.confirmLabel ?? "Confirm"}
  danger={confirmation?.danger ?? false}
  {busy}
  onConfirm={confirmAction}
  onClose={cancelConfirmation}
/>

<style>
  .workspace { padding:30px 36px; min-width:0; }

  .workspace-header {
    display:flex; align-items:center; justify-content:space-between;
    gap:20px; margin-bottom:25px;
  }

  h1 {
    margin:0 0 7px; color:var(--text);
    font-size:29px; letter-spacing:-.4px;
  }

  p { margin:0; color:var(--muted); font-size:13px; }

  button {
    width:auto; margin:0; border:1px solid var(--border);
    border-radius:6px; padding:9px 15px;
    background:var(--surface); color:var(--text);
    font-size:13px; cursor:pointer;
  }

  button:hover:not(:disabled) { border-color:var(--muted); }
  button:disabled { opacity:.45; cursor:not-allowed; }

  .workspace-tabs {
    display:flex; gap:24px; align-items:center;
    border-bottom:1px solid var(--border); margin-bottom:27px;
    overflow-x:auto;
  }

  .workspace-tabs button {
    background:transparent; border:0; border-radius:0;
    border-bottom:3px solid transparent; color:var(--muted);
    padding:12px 5px 15px; white-space:nowrap;
  }

  .workspace-tabs button.active {
    color:var(--text); border-bottom-color:var(--accent);
  }

  .review-queue { margin-top:28px; }

  .message {
    display:flex; justify-content:space-between; align-items:center;
    gap:12px; padding:13px 16px; margin-bottom:20px;
    border-radius:7px; font-size:13px;
  }

  .message button {
    padding:0 7px; font-size:19px;
    background:transparent; border:0; color:inherit;
  }

  .error {
    background:#392629; border:1px solid #78434a;
    color:#f2a3aa;
  }

  .success {
    background:#203d32; border:1px solid #38604d;
    color:#b4e3cd;
  }

  .loading {
    padding:45px; text-align:center;
    color:var(--muted); background:var(--surface);
    border:1px solid var(--border); border-radius:8px;
  }

  .panel-footer {
    display:flex; justify-content:flex-end; align-items:center; gap:9px;
  }

  .primary {
    background:var(--accent); border-color:var(--accent); color:#fff;
  }

  @media (max-width:768px) {
    .workspace { padding:20px 16px; }
    .workspace-tabs { gap:16px; }
    .workspace-header { align-items:flex-start; }
  }
</style>