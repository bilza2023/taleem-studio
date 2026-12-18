
<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";
  import { config } from "$lib/config.js";

  let courses = $state([]);
  let loading = $state(true);
  let error = $state("");
  let search = $state("");

  let filteredCourses = $derived(
    courses.filter(course =>
      `${course.title ?? ""} ${course.slug ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  async function loadCourses() {
    loading = true;
    error = "";
    try {
      courses = await send("course", "list", {});
    } catch (err) {
      error = err.message || "Unable to load courses.";
    } finally {
      loading = false;
    }
  }

  function addChapter(slug) {
    goto(`/super/create/group?course=${encodeURIComponent(slug)}`);
  }

  function sortChapters(slug) {
    goto(`/super/create/sort-groups?course=${encodeURIComponent(slug)}`);
  }

  function deleteChapters(slug) {
    goto(`/super/create/delete-group?course=${encodeURIComponent(slug)}`);
  }

  function manageCourse(slug) {
    goto(`/super/edit/course?slug=${encodeURIComponent(slug)}`);
  }

  function manageLibrary(slug) {
    goto(`/super/course?course=${encodeURIComponent(slug)}`);
  }

  onMount(loadCourses);
</script>

<svelte:head>
  <title>Courses | Super Admin</title>
</svelte:head>

<div class="courses-page">

  <!-- Compact single-row toolbar -->
  <div class="courses-toolbar">
    <div class="toolbar-title">
      <div class="eyebrow">PLATFORM MANAGEMENT</div>
      <h1>Courses</h1>
    </div>

    <div class="toolbar-stats">
      <span>Total <strong>{courses.length}</strong></span>
      <span>Showing <strong>{filteredCourses.length}</strong></span>
    </div>

    <input
      type="search"
      placeholder="Search courses..."
      bind:value={search}
    />

    <button class="refresh-btn" onclick={loadCourses} disabled={loading}>
      <span class="refresh-icon">↻</span> Refresh
    </button>
  </div>

  {#if loading}
    <p class="state">Loading courses...</p>
  {:else if error}
    <div class="error">
      {error}
      <button onclick={loadCourses}>Try again</button>
    </div>
  {:else if !filteredCourses.length}
    <div class="empty">
      {search ? "No matching courses found." : "No courses available yet."}
    </div>
  {:else}
    <div class="course-grid">
      {#each filteredCourses as course (course.slug)}
        <article class="course-card">

          {#if course.thumbnail}
            <div class="course-thumbnail">
              <img
                src={`${config.basePath}/content/images/${course.thumbnail}`}
                alt={course.title}
                loading="lazy"
              />
            </div>
          {/if}

          <div class="card-top">
            <div class="course-info">
              <h2>{course.title}</h2>
              <span class="slug">{course.slug}</span>
            </div>

            <span
              class="access"
              class:subscription={String(course.access).toUpperCase() === "SUBSCRIPTION"}
            >
              {course.access || "Unknown"}
            </span>
          </div>

          <div class="card-actions">


            <button class="action library" onclick={() => manageLibrary(course.slug)}>
              <span class="action-icon">▤</span>
              <span>Manage Library</span>
            </button>

          
            <button class="action add" onclick={() => addChapter(course.slug)}>
              <span class="action-icon">＋</span>
              <span>Add Chapter</span>
            </button>

            <button class="action sort" onclick={() => sortChapters(course.slug)}>
              <span class="action-icon">↕</span>
              <span>Sort Chapters</span>
            </button>

            <button class="action delete" onclick={() => deleteChapters(course.slug)}>
              <span class="action-icon">−</span>
              <span>Delete Chapters</span>
            </button>

            <button class="action manage" onclick={() => manageCourse(course.slug)}>
              <span class="action-icon">⚙</span>
              <span>Manage Course</span>
            </button>

          </div>
        </article>
      {/each}
    </div>
  {/if}
</div>

<style>
  .courses-page {
    min-height: 100%;
    padding: 20px 28px;
    color: #eee5e6;
    background: #211d1e;
  }

  /* ---------- Compact toolbar ---------- */
  .courses-toolbar {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 22px;
    flex-wrap: wrap;
  }

  .toolbar-title {
    flex-shrink: 0;
  }

  .eyebrow {
    color: #d17b84;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.5px;
  }

  .toolbar-title h1 {
    margin: 3px 0 0;
    font-size: 23px;
    color: #f1dadd;
  }

  .toolbar-stats {
    display: flex;
    align-items: center;
    gap: 14px;
    color: #a7979a;
    font-size: 12px;
    white-space: nowrap;
  }

  .toolbar-stats strong {
    color: #f1dadd;
    font-size: 17px;
    margin-left: 4px;
  }

  .courses-toolbar input {
    flex: 1;
    min-width: 150px;
    max-width: 380px;
    margin: 0;
    padding: 10px 13px;
    border: 1px solid #493b3e;
    border-radius: 7px;
    background: #292426;
    color: #eee5e6;
    outline: none;
  }

  input:focus {
    border-color: #b76570;
  }

  input::placeholder {
    color: #887b7e;
  }

  .refresh-btn {
    width: auto;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0;
    border: 1px solid #75434a;
    border-radius: 7px;
    padding: 9px 15px;
    background: #512b30;
    color: #f4dfe1;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
  }

  .refresh-btn:hover:not(:disabled) {
    background: #693840;
  }

  .refresh-icon {
    font-size: 16px;
  }

  button:disabled {
    opacity: .5;
    cursor: default;
  }

  /* ---------- Course grid ---------- */
  .course-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
    gap: 15px;
  }

  .course-card {
    padding: 15px;
    border: 1px solid #403638;
    border-radius: 10px;
    background: #292426;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 175px;
    gap: 15px;
    transition: border-color .2s;
  }

  .course-card:hover {
    border-color: #654148;
  }

  /* ---------- Thumbnail ---------- */
  .course-thumbnail {
    width: 100%;
    height: 138px;
    overflow: hidden;
    border-radius: 7px;
    background: #211d1e;
    border: 1px solid #403638;
  }

  .course-thumbnail img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* ---------- Course information ---------- */
  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }

  .course-info {
    min-width: 0;
  }

  .course-info h2 {
    margin: 0 0 7px;
    color: #f1dadd;
    font-size: 15px;
  }

  .slug {
    color: #a7979a;
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .access {
    flex-shrink: 0;
    padding: 5px 9px;
    border-radius: 20px;
    background: #24372b;
    color: #a5d5b3;
    font-size: 9px;
    font-weight: 800;
    text-transform: uppercase;
  }

  .access.subscription {
    background: #39301f;
    color: #e4c477;
  }

  /* ---------- Actions ---------- */
  .card-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid #403638;
  }

  .action {
    width: 100%;
    min-height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    margin: 0;
    padding: 8px 10px;
    border: 1px solid transparent;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: background .15s, border-color .15s;
  }

  .action-icon {
    font-size: 16px;
    line-height: 1;
  }

  .action.manage {
    grid-column: 1 / -1;
    background: #30303b;
    border-color: #56536c;
    color: #d0cbea;
  }

  .action.manage:hover {
    background: #403d50;
    border-color: #77718f;
  }

  .action.library {
    grid-column: 1 / -1;
    background: #293b35;
    border-color: #426c59;
    color: #b8dfc9;
  }

  .action.library:hover {
    background: #354d43;
    border-color: #609477;
  }

  .action.add {
    background: #512f35;
    border-color: #75434a;
    color: #f3dadd;
  }

  .action.add:hover {
    background: #693840;
    border-color: #a45c67;
  }

  .action.sort {
    background: #30303b;
    border-color: #4c4b60;
    color: #c9c5e8;
  }

  .action.sort:hover {
    background: #3d3c4d;
    border-color: #716d91;
  }

  .action.delete {
    grid-column: 1 / -1;
    background: #302426;
    border-color: #674047;
    color: #d99199;
  }

  .action.delete:hover {
    background: #472b30;
    border-color: #a65b66;
  }

  /* ---------- States ---------- */
  .state,
  .empty {
    padding: 35px;
    text-align: center;
    color: #a7979a;
  }

  .error {
    padding: 20px;
    color: #e5a0a5;
  }

  .error button {
    width: auto;
    margin-left: 12px;
    padding: 7px 12px;
    border: 1px solid #75434a;
    border-radius: 6px;
    background: #512b30;
    color: #f4dfe1;
    cursor: pointer;
  }

  /* ---------- Responsive ---------- */
  @media (max-width: 700px) {
    .courses-page {
      padding: 16px;
    }

    .courses-toolbar {
      gap: 12px;
    }

    .toolbar-title {
      width: 100%;
    }

    .courses-toolbar input {
      max-width: none;
    }

    .course-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
