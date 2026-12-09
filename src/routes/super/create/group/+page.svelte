
<script>
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";

  const courseSlug = page.url.searchParams.get("course");

  let message = $state(courseSlug ? "" : "Error: course is required.");
  let saving = $state(false);

  let form = $state({ slug: "", title: "" });

  async function submit() {
    if (!courseSlug || !form.slug.trim() || !form.title.trim()) return;

    message = "";
    saving = true;

    try {
      await send("group", "create", {
        courseSlug,
        slug: form.slug.trim(),
        title: form.title.trim()
      });

      message = "Chapter created successfully.";
      form = { slug: "", title: "" };
    } catch (error) {
      console.error(error);
      message = `Error: ${error.message}`;
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>New Chapter | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  <div class="eyebrow">CONTENT STRUCTURE / CHAPTERS</div>
  <h1>New Chapter</h1>
  <p class="subtitle">Add a chapter to a course syllabus.</p>

  {#if courseSlug}
    <div class="identity">
      <span>COURSE</span>
      <strong>{courseSlug}</strong>
    </div>

    <form onsubmit={e => { e.preventDefault(); submit(); }}>
      <label>
        Chapter Slug
        <input bind:value={form.slug} placeholder="chapter-1-introduction" required />
        <small>Unique identifier used internally.</small>
      </label>

      <label>
        Chapter Title
        <input bind:value={form.title} placeholder="Chapter 1: Introduction" required />
      </label>

      <div class="actions">
        <button type="submit" disabled={saving}>
          {saving ? "Creating..." : "Create Chapter"}
        </button>
        <button type="button" class="secondary" onclick={() => goto("/super/courses")}>
          Cancel
        </button>
      </div>
    </form>
  {:else}
    <div class="error">
      No course selected. Open this page with a course slug in the URL.
    </div>
  {/if}

  {#if message}
    <div class:success={message.includes("successfully")} class="message">
      {message}
    </div>
  {/if}
</div>

<style>
  .page { max-width:850px; margin:0 auto; padding:32px; color:#eee5e6; }
  .eyebrow { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1.5px; }
  h1 { margin:8px 0; color:#f1dadd; font-size:27px; }
  .subtitle { margin:0 0 28px; color:#a7979a; font-size:13px; }
  .identity { display:flex; flex-direction:column; gap:6px; padding:15px; margin-bottom:25px; border:1px solid #493b3e; border-radius:8px; background:#292426; }
  .identity span { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1px; }
  .identity strong { font-size:14px; }
  form { display:grid; gap:20px; }
  label { display:grid; gap:8px; color:#e5d3d6; font-size:13px; font-weight:600; }
  input { box-sizing:border-box; width:100%; padding:12px; border:1px solid #493b3e; border-radius:7px; outline:none; background:#292426; color:#eee5e6; font:inherit; }
  input:focus { border-color:#b76570; }
  input::placeholder { color:#887b7e; }
  label small { color:#a7979a; font-size:10px; font-weight:400; }
  .actions { display:flex; gap:10px; margin-top:5px; }
  button { padding:11px 18px; border:1px solid #75434a; border-radius:7px; background:#512b30; color:#f4dfe1; font:inherit; font-size:12px; font-weight:700; cursor:pointer; }
  button:hover { background:#693840; }
  button:disabled { opacity:.5; cursor:default; }
  button.secondary { border-color:#493b3e; background:#292426; color:#c9b8bb; }
  .message,.error { margin-top:20px; padding:13px; border:1px solid #75434a; border-radius:7px; background:#38272b; color:#e6a0a5; font-size:13px; }
  .message.success { border-color:#426e55; background:#24372b; color:#a5d5b3; }
</style>
