
<script>
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";
  import ImagePicker from "$lib/components/ImagePicker.svelte";

  let form = $state({
    slug: "",
    title: "",
    description: "",
    access: "OPEN",
    isVisible: true,
    thumbnail: ""
  });

  let loading = $state(false);
  let error = $state("");
  let success = $state("");

  async function createCourse() {
    error = "";
    success = "";

    const slug = form.slug.trim();
    const title = form.title.trim();

    if (!slug || !title) {
      error = "Course slug and title are required.";
      return;
    }

    loading = true;

    try {
      const result = await send("course", "create", {
        ...form,
        slug,
        title,
        description: form.description.trim(),
        thumbnail: form.thumbnail.trim()
      });

      if (result?.error) throw new Error(result.error);

      success = "Course created successfully.";

      form = {
        slug: "",
        title: "",
        description: "",
        access: "OPEN",
        isVisible: true,
        thumbnail: ""
      };
    } catch (err) {
      error = err.message || "Unable to create course.";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Create Course | Super Admin</title>
</svelte:head>

<div class="create-page">
  <header class="page-header">
    <div class="eyebrow">PLATFORM MANAGEMENT</div>
    <h1>Create Course</h1>
    <p>Create a new course for the Taleem platform.</p>
  </header>

  <form class="course-form" onsubmit={(e) => { e.preventDefault(); createCourse(); }}>
    <div class="field">
      <label for="slug">Course Slug</label>
      <input id="slug" bind:value={form.slug} placeholder="fbise9math" required />
      <small>Unique identifier used in URLs and course references.</small>
    </div>

    <div class="field">
      <label for="title">Course Title</label>
      <input id="title" bind:value={form.title} placeholder="Class 9 Mathematics" required />
    </div>

    <div class="field">
      <label for="description">Description</label>
      <textarea id="description" bind:value={form.description} placeholder="Course description..." rows="3"></textarea>
    </div>

    <div class="field">
      <label>Access</label>
      <div class="access-options">
        {#each [
          { value: "OPEN", label: "Open" },
          { value: "MEMBERS", label: "Members" },
          { value: "SUBSCRIPTION", label: "Subscription" }
        ] as option}
          <button
            type="button"
            class:active={form.access === option.value}
            onclick={() => form.access = option.value}
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>

    <label class="visibility">
      <input type="checkbox" bind:checked={form.isVisible} />
      <span>
        **Visible**
        <small>List this course on the public website.</small>
      </span>
    </label>

    <div class="field">
      <label>Course Thumbnail</label>
      <div class="image-picker">
        <ImagePicker
          value={form.thumbnail}
          type="image"
          onUse={(slug) => form.thumbnail = slug}
        />
      </div>
      <small>Choose an image from the Taleem asset library.</small>
    </div>

    {#if error}
      <div class="message error">{error}</div>
    {/if}

    {#if success}
      <div class="message success">{success}</div>
    {/if}

    <div class="actions">
      <button class="primary" type="submit" disabled={loading}>
        {loading ? "Creating..." : "Create Course"}
      </button>
      <button class="secondary" type="button" onclick={() => goto("/super/courses")}>
        Cancel
      </button>
    </div>
  </form>
</div>

<style>
  .create-page { min-height: 100%; padding: 30px; background: #211d1e; color: #eee5e6; }
  .page-header { max-width: 750px; margin: 0 auto 25px; }
  .eyebrow { color: #d17b84; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; }
  h1 { margin: 7px 0; color: #f1dadd; font-size: 26px; }
  .page-header p { margin: 0; color: #a7979a; font-size: 13px; }
  .course-form { max-width: 750px; margin: 0 auto; padding: 23px; border: 1px solid #403638; border-radius: 10px; background: #292426; }
  .field { margin-bottom: 20px; }
  .field > label { display: block; margin-bottom: 9px; color: #e8d5d8; font-size: 12px; font-weight: 700; }
  input:not([type="checkbox"]), textarea { width: 100%; box-sizing: border-box; padding: 11px 13px; border: 1px solid #493b3e; border-radius: 7px; outline: none; background: #211d1e; color: #eee5e6; font: inherit; font-size: 13px; }
  input:focus, textarea:focus { border-color: #b76570; }
  input::placeholder, textarea::placeholder { color: #887b7e; }
  textarea { resize: vertical; }
  small { display: block; margin-top: 7px; color: #a7979a; font-size: 10px; }
  .access-options { display: flex; flex-wrap: wrap; gap: 9px; }
  .access-options button { padding: 8px 17px; border: 1px solid #493b3e; border-radius: 22px; background: #211d1e; color: #c8b9bc; cursor: pointer; }
  .access-options button.active { border-color: #b76570; background: #512b30; color: #f4dfe1; }
  .visibility { display: flex; align-items: flex-start; gap: 10px; margin: 4px 0 22px; color: #e8d5d8; font-size: 12px; font-weight: 700; cursor: pointer; }
  .visibility input { accent-color: #bd727d; }
  .visibility small { font-weight: 400; }
  .image-picker { padding: 12px; border: 1px solid #493b3e; border-radius: 7px; background: #211d1e; }
  .message { margin: 15px 0; padding: 12px; border-radius: 7px; font-size: 13px; }
  .error { border: 1px solid #75434a; background: #382529; color: #e5a0a5; }
  .success { border: 1px solid #426b56; background: #23382c; color: #a8d5b7; }
  .actions { display: flex; gap: 10px; margin-top: 22px; }
  .actions button { padding: 10px 17px; border-radius: 7px; cursor: pointer; font-size: 12px; }
  .primary { border: 1px solid #75434a; background: #512b30; color: #f4dfe1; }
  .primary:hover { background: #693840; }
  .primary:disabled { opacity: .6; cursor: wait; }
  .secondary { border: 1px solid #493b3e; background: transparent; color: #c8b9bc; }
  @media (max-width: 650px) { .create-page { padding: 16px; } .course-form { padding: 17px; } }
</style>
