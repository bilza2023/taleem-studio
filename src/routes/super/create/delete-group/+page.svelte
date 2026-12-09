

<script>
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";

  const courseSlug = page.url.searchParams.get("course") || "";

  let groups = $state([]);
  let loading = $state(true);
  let deleting = $state(null);
  let error = $state("");
  let message = $state("");

  async function loadGroups() {
    loading = true;
    error = "";
    message = "";
    try {
      groups = await send("group", "list", { courseSlug });
    } catch (err) {
      error = err.message || "Unable to load chapters.";
    } finally {
      loading = false;
    }
  }


async function deleteGroup(group) {
  const name = group.title || group.slug;

  if (!confirm(`Delete chapter "${name}"?\n\nThis action cannot be undone.`)) return;

  deleting = group.slug;
  error = "";
  message = "";

  try {
    const result = await send("group", "delete", {
      courseSlug: courseSlug,
      groupSlug: group.slug
    });

    if (!result?.ok) {
      throw new Error(result?.error || "Server did not confirm deletion.");
    }

    groups = groups.filter(g => g.slug !== group.slug);
    message = `Chapter "${name}" deleted successfully.`;

  } catch (err) {
    console.error("DELETE GROUP ERROR:", err);
    error = err.message || "Unable to delete chapter.";

  } finally {
    deleting = null;
  }
}


  onMount(() => {
    if (courseSlug) loadGroups();
    else loading = false;
  });
</script>

<svelte:head>
  <title>Delete Chapters | Super Admin</title>
</svelte:head>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">CONTENT STRUCTURE</div>
      <h1>Delete Chapters</h1>
      <p>Remove chapters from a course.</p>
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
    </section>

    <section class="delete-panel">
      <div class="panel-header">
        <div>
          <h2>Course Chapters</h2>
          <p>Select a chapter to delete it.</p>
        </div>
        <span class="count">{groups.length} chapters</span>
      </div>

      {#if groups.length}
        <div class="group-list">
          {#each groups as group (group.slug)}
            <div class="group-row">
              <div class="group-info">
                <strong>{group.title || group.slug}</strong>
                <code>{group.slug}</code>
              </div>

              <button
                class="danger"
                disabled={deleting !== null}
                onclick={() => deleteGroup(group)}
              >
                {deleting === group.slug ? "Deleting..." : "Delete"}
              </button>
            </div>
          {/each}
        </div>
      {:else}
        <div class="empty">This course has no chapters.</div>
      {/if}

      {#if error}
        <div class="notice error">{error}</div>
      {/if}

      {#if message}
        <div class="notice success">{message}</div>
      {/if}

      <div class="actions">
        <button class="secondary" onclick={loadGroups} disabled={deleting !== null}>
          ↻ Refresh Chapters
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
  .course-info, .delete-panel { max-width: 1050px; margin: 0 auto 20px; border: 1px solid #403638; border-radius: 10px; background: #292426; }
  .course-info { display: flex; flex-wrap: wrap; gap: 35px; padding: 18px 22px; }
  .course-info div { display: flex; flex-direction: column; gap: 7px; }
  .course-info span { color: #a7979a; font-size: 10px; letter-spacing: 1px; }
  .course-info strong { color: #f1dadd; font-size: 16px; }
  .delete-panel { padding: 22px; }
  .panel-header { display: flex; justify-content: space-between; align-items: center; gap: 15px; margin-bottom: 18px; }
  h2 { margin: 0 0 6px; color: #f1dadd; font-size: 17px; }
  .count { color: #d17b84; font-size: 12px; }
  .group-list { display: grid; gap: 8px; }
  .group-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; min-height: 65px; padding: 10px 13px; border: 1px solid #403638; border-radius: 8px; background: #211d1e; }
  .group-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .group-info strong { color: #eee5e6; font-size: 13px; }
  .group-info code { color: #a7979a; font-size: 11px; overflow-wrap: anywhere; }
  button { cursor: pointer; }
  button:disabled { opacity: .4; cursor: not-allowed; }
  .danger { flex-shrink: 0; padding: 8px 13px; border: 1px solid #75434a; border-radius: 7px; background: #382326; color: #e5a0a5; font-size: 12px; }
  .danger:hover:not(:disabled) { background: #512b30; border-color: #bd6972; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; padding-top: 18px; border-top: 1px solid #403638; }
  .primary, .secondary { padding: 10px 16px; border-radius: 7px; cursor: pointer; font-size: 12px; }
  .primary { border: 1px solid #75434a; background: #512b30; color: #f4dfe1; }
  .primary:hover:not(:disabled) { background: #693840; }
  .secondary { border: 1px solid #493b3e; background: transparent; color: #c8b9bc; }
  .notice { max-width: 1050px; margin: 15px auto; padding: 13px; border: 1px solid #403638; border-radius: 7px; background: #292426; color: #c8b9bc; font-size: 13px; }
  .notice.error { border-color: #75434a; color: #e5a0a5; }
  .notice.success { border-color: #426b56; color: #a8d5b7; }
  .empty { padding: 35px; text-align: center; color: #a7979a; }
  @media (max-width: 650px) {
    .page { padding: 16px; }
    .delete-panel { padding: 15px; }
    .course-info { gap: 20px; }
    .page-header { align-items: flex-start; }
  }
</style>
