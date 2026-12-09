
<script>
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";

  const courseSlug = page.url.searchParams.get("course") || "";

  let groups = $state([]);
  let loading = $state(true);
  let saving = $state(false);
  let error = $state("");
  let message = $state("");
  let changed = $state(false);

  function move(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= groups.length) return;

    const updated = [...groups];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    groups = updated;
    changed = true;
    message = "";
    error = "";
  }

  async function loadGroups() {
    loading = true;
    error = "";
    try {
      groups = await send("group", "list", { courseSlug });
      changed = false;
    } catch (err) {
      error = err.message || "Unable to load chapters.";
    } finally {
      loading = false;
    }
  }

  async function saveOrder() {
    if (!changed || saving) return;

    saving = true;
    error = "";
    message = "";

    try {
      const result = await send("group", "reorder", {
        courseSlug,
        slugs: groups.map(g => g.slug)
      });

      if (Array.isArray(result)) groups = result;
      changed = false;
      message = "Chapter order saved successfully.";
    } catch (err) {
      error = err.message || "Unable to save chapter order.";
    } finally {
      saving = false;
    }
  }

  function resetOrder() {
    loadGroups();
  }

  onMount(() => {
    if (courseSlug) loadGroups();
    else loading = false;
  });
</script>

<svelte:head>
  <title>Sort Chapters | Super Admin</title>
</svelte:head>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">CONTENT STRUCTURE</div>
      <h1>Sort Chapters</h1>
      <p>Arrange the chapters of a course in syllabus order.</p>
    </div>
    <button class="secondary" onclick={() => goto("/super/courses")}>
      ← Courses
    </button>
  </header>

  {#if !courseSlug}
    <div class="notice error">Course slug is missing. Open this page from the Courses section.</div>
  {:else if loading}
    <div class="notice">Loading chapters...</div>
  {:else if error && !groups.length}
    <div class="notice error">{error}</div>
    <button class="primary" onclick={loadGroups}>Try Again</button>
  {:else}
    <section class="course-info">
      <div>
        <span>COURSE</span>
        <strong>{courseSlug}</strong>
      </div>
      <div>
        <span>TOTAL CHAPTERS</span>
        <strong>{groups.length}</strong>
      </div>
      <div>
        <span>STATUS</span>
        <strong class:unsaved={changed}>{changed ? "Unsaved changes" : "Saved"}</strong>
      </div>
    </section>

    <section class="sort-panel">
      <div class="panel-header">
        <div>
          <h2>Chapter Order</h2>
          <p>Use the arrows to move chapters into the correct order.</p>
        </div>
        <span class="count">{groups.length} chapters</span>
      </div>

      {#if groups.length}
        <div class="group-list">
          {#each groups as group, index (group.slug)}
            <div class="group-row">
              <div class="position">{index + 1}</div>

              <div class="group-info">
                <strong>{group.title || group.slug}</strong>
                <code>{group.slug}</code>
              </div>

              <div class="move-controls">
                <button
                  title="Move up"
                  aria-label="Move {group.title || group.slug} up"
                  disabled={index === 0 || saving}
                  onclick={() => move(index, -1)}
                >↑</button>
                <button
                  title="Move down"
                  aria-label="Move {group.title || group.slug} down"
                  disabled={index === groups.length - 1 || saving}
                  onclick={() => move(index, 1)}
                >↓</button>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <div class="empty">This course has no chapters yet.</div>
      {/if}

      {#if error}
        <div class="notice error">{error}</div>
      {/if}
      {#if message}
        <div class="notice success">{message}</div>
      {/if}

      <div class="actions">
        <button class="primary" onclick={saveOrder} disabled={!changed || saving || !groups.length}>
          {saving ? "Saving..." : "Save Chapter Order"}
        </button>
        <button class="secondary" onclick={resetOrder} disabled={!changed || saving}>
          Reset
        </button>
      </div>
    </section>
  {/if}
</div>

<style>
  .page { min-height: 100%; padding: 28px; background: #211d1e; color: #eee5e6; }
  .page-header { max-width: 1050px; margin: 0 auto 25px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .eyebrow { color: #d17b84; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; }
  h1 { margin: 7px 0; color: #f1dadd; font-size: 26px; }
  .page-header p, .panel-header p { margin: 0; color: #a7979a; font-size: 13px; }
  .course-info, .sort-panel { max-width: 1050px; margin: 0 auto 20px; border: 1px solid #403638; border-radius: 10px; background: #292426; }
  .course-info { display: flex; flex-wrap: wrap; gap: 35px; padding: 18px 22px; }
  .course-info div { display: flex; flex-direction: column; gap: 7px; }
  .course-info span { color: #a7979a; font-size: 10px; letter-spacing: 1px; }
  .course-info strong { color: #f1dadd; font-size: 16px; }
  .course-info strong.unsaved { color: #e5b66e; }
  .sort-panel { padding: 22px; }
  .panel-header { display: flex; justify-content: space-between; align-items: center; gap: 15px; margin-bottom: 18px; }
  h2 { margin: 0 0 6px; color: #f1dadd; font-size: 17px; }
  .count { color: #d17b84; font-size: 12px; }
  .group-list { display: grid; gap: 8px; }
  .group-row { display: flex; align-items: center; gap: 14px; min-height: 65px; padding: 10px 13px; border: 1px solid #403638; border-radius: 8px; background: #211d1e; }
  .position { display: grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: 7px; background: #512b30; color: #f1dadd; font-weight: 700; font-size: 13px; }
  .group-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .group-info strong { color: #eee5e6; font-size: 13px; }
  .group-info code { color: #a7979a; font-size: 11px; overflow-wrap: anywhere; }
  .move-controls { display: flex; gap: 6px; }
  .move-controls button { width: 34px; height: 34px; border: 1px solid #493b3e; border-radius: 7px; background: #292426; color: #e8c5ca; font-size: 18px; cursor: pointer; }
  .move-controls button:hover:not(:disabled) { background: #512b30; border-color: #75434a; }
  button:disabled { opacity: .3; cursor: not-allowed; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; padding-top: 18px; border-top: 1px solid #403638; }
  .primary, .secondary { padding: 10px 16px; border-radius: 7px; cursor: pointer; font-size: 12px; }
  .primary { border: 1px solid #75434a; background: #512b30; color: #f4dfe1; }
  .primary:hover:not(:disabled) { background: #693840; }
  .secondary { border: 1px solid #493b3e; background: transparent; color: #c8b9bc; }
  .notice { max-width: 1050px; margin: 15px auto; padding: 13px; border: 1px solid #403638; border-radius: 7px; background: #292426; color: #c8b9bc; font-size: 13px; }
  .notice.error { border-color: #75434a; color: #e5a0a5; }
  .notice.success { border-color: #426b56; color: #a8d5b7; }
  .empty { padding: 35px; text-align: center; color: #a7979a; }
  @media (max-width: 650px) { .page { padding: 16px; } .sort-panel { padding: 15px; } .course-info { gap: 20px; } .page-header { align-items: flex-start; } }
</style>
