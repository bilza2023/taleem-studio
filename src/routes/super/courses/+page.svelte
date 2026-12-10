
<script>
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";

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
  <header class="page-header">
    <div>
      <div class="eyebrow">PLATFORM MANAGEMENT</div>
      <h1>Courses</h1>
      <p>Manage courses and their syllabus structure.</p>
    </div>
  </header>

  <section class="summary">
    <div class="summary-card">
      <span>Total Courses</span>
      <strong>{courses.length}</strong>
    </div>
    <div class="summary-card">
      <span>Showing</span>
      <strong>{filteredCourses.length}</strong>
    </div>
  </section>

  <div class="toolbar">
    <input type="search" placeholder="Search courses..." bind:value={search} />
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
          <div class="card-top">
            <div class="course-info">
              <h2>{course.title}</h2>
              <span class="slug">{course.slug}</span>
            </div>

            <span
              class:subscription={String(course.access).toUpperCase() === "SUBSCRIPTION"}
              class="access"
            >
              {course.access || "Unknown"}
            </span>
          </div>

          <div class="card-actions">
         
            <button class="action manage" onclick={() => manageCourse(course.slug)}>
    <span class="action-icon">⚙</span>
  <span>Manage Course</span>
</button>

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
          </div>
        </article>
      {/each}
    </div>
  {/if}
</div>

<style>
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
  .courses-page { min-height:100%; padding:28px; color:#eee5e6; background:#211d1e; }
  .page-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:25px; }
  .eyebrow { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1.5px; }
  h1 { margin:7px 0; font-size:26px; color:#f1dadd; }
  .page-header p { margin:0; color:#a7979a; font-size:13px; }

  .summary { display:flex; gap:14px; margin-bottom:22px; }
  .summary-card { min-width:160px; padding:16px 20px; border:1px solid #403638; border-radius:9px; background:#292426; display:flex; flex-direction:column; gap:8px; }
  .summary-card span { color:#a7979a; font-size:12px; }
  .summary-card strong { color:#f1dadd; font-size:25px; }

  .toolbar { display:flex; gap:10px; margin-bottom:22px; }
  input { flex:1; max-width:420px; padding:10px 13px; border:1px solid #493b3e; border-radius:7px; background:#292426; color:#eee5e6; outline:none; }
  input:focus { border-color:#b76570; }
  input::placeholder { color:#887b7e; }

  .refresh-btn { width:auto; display:flex; align-items:center; gap:7px; border:1px solid #75434a; border-radius:7px; padding:9px 15px; background:#512b30; color:#f4dfe1; cursor:pointer; font-size:12px; font-weight:600; }
  .refresh-btn:hover:not(:disabled) { background:#693840; }
  .refresh-icon { font-size:16px; }
  button:disabled { opacity:.5; cursor:default; }

  .course-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(290px,1fr)); gap:15px; }
  .course-card { padding:18px; border:1px solid #403638; border-radius:10px; background:#292426; display:flex; flex-direction:column; justify-content:space-between; min-height:175px; gap:20px; transition:border-color .2s,transform .2s; }
  .course-card:hover { border-color:#654148; }
  .card-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
  .course-info { min-width:0; }
  .course-info h2 { margin:0 0 7px; color:#f1dadd; font-size:15px; }
  .slug { color:#a7979a; font-size:11px; overflow-wrap:anywhere; }
  .access { flex-shrink:0; padding:5px 9px; border-radius:20px; background:#24372b; color:#a5d5b3; font-size:9px; font-weight:800; text-transform:uppercase; }
  .access.subscription { background:#39301f; color:#e4c477; }

  .card-actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding-top:14px; border-top:1px solid #403638; }
  .action { width:100%; min-height:38px; display:flex; align-items:center; justify-content:center; gap:7px; padding:8px 10px; border:1px solid transparent; border-radius:7px; font-size:11px; font-weight:700; cursor:pointer; transition:background .15s,border-color .15s; }
  .action-icon { font-size:16px; line-height:1; }

  .action.add { background:#512f35; border-color:#75434a; color:#f3dadd; }
  .action.add:hover { background:#693840; border-color:#a45c67; }

  .action.sort { background:#30303b; border-color:#4c4b60; color:#c9c5e8; }
  .action.sort:hover { background:#3d3c4d; border-color:#716d91; }

  .action.delete { grid-column:1 / -1; background:#302426; border-color:#674047; color:#d99199; }
  .action.delete:hover { background:#472b30; border-color:#a65b66; }

  .state,.empty { padding:35px; text-align:center; color:#a7979a; }
  .error { padding:20px; color:#e5a0a5; }
  .error button { width:auto; margin-left:12px; padding:7px 12px; border:1px solid #75434a; border-radius:6px; background:#512b30; color:#f4dfe1; cursor:pointer; }

  @media(max-width:650px) {
    .courses-page { padding:16px; }
    .summary-card { min-width:0; flex:1; }
    .course-grid { grid-template-columns:1fr; }
  }
</style>
