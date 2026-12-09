
<script>
  import { onMount } from "svelte";
  import { send } from "$lib/send/index.js";

  let admins = $state([]);
  let courses = $state([]);
  let selected = $state(null);
  let authorized = $state(null);
  let error = $state("");
  let loading = $state(true);
  let saving = $state(false);

  let success = $state("");
  let email = $state("");
  let password = $state("");
  let isActive = $state(true);

  function parseSlugs(value) {
    if (Array.isArray(value)) return value;
    try { return JSON.parse(value || "[]"); }
    catch { return []; }
  }

  let assignedSlugs = $derived(new Set(parseSlugs(selected?.courseSlugs)));

  async function loadAll() {
    try {
      const [adminData, courseData] = await Promise.all([
        send("admin", "list", {}),
        send("course", "list", {})
      ]);
      admins = adminData;
      courses = courseData;

      if (selected) {
        selected = admins.find(a => a.email === selected.email) ?? null;
      }
      authorized = true;
    } catch (err) {
      authorized = false;
      error = err.message || "Unable to load administrator data.";
    } finally {
      loading = false;
    }
  }

  onMount(loadAll);

  function selectAdmin(admin) {
    selected = admin;
    email = admin.email;
    password = "";
    isActive = admin.isActive;
    error = "";
  }

  function newAdmin() {
    selected = null;
    email = "";
    password = "";
    isActive = true;
    error = "";
  }

async function saveAdmin() {
  error = "";
  success = "";
  saving = true;

  try {
    const isEditing = !!selected;

    if (isEditing) {
      const data = { isActive };
      if (password) data.password = password;

      await send("admin", "update", {
        email: selected.email,
        changes: data
      });
    } else {
      if (!email.trim() || !password) {
        error = "Email and password are required.";
        return;
      }

      await send("admin", "create", {
        email: email.trim(),
        password
      });
    }

    await loadAll();
    success = isEditing
      ? "Administrator updated successfully."
      : "Administrator created successfully.";

    if (!isEditing) newAdmin();
    else password = "";

  } catch (err) {
    error = err.message || "Unable to save administrator.";
  } finally {
    saving = false;
  }
}

  async function deleteAdmin() {
    if (!selected) return;
    if (!confirm(`Delete administrator ${selected.email}?`)) return;

    try {
      await send("admin", "delete", { email: selected.email });
      selected = null;
      await loadAll();
      newAdmin();
    } catch (err) {
      error = err.message;
    }
  }

  async function toggleCourse(courseSlug, checked) {
    if (!selected || saving) return;

    error = "";
    const previous = selected;
    const current = parseSlugs(selected.courseSlugs);
    const next = checked
      ? [...new Set([...current, courseSlug])]
      : current.filter(slug => slug !== courseSlug);

    // Update the interface immediately.
    selected = { ...selected, courseSlugs: JSON.stringify(next) };
    admins = admins.map(a => a.email === selected.email ? selected : a);

    try {
      if (checked) {
        await send("admin", "assignCourse", {
          email: selected.email,
          courseSlug
        });
      } else {
        await send("admin", "unassignCourse", {
          email: selected.email,
          courseSlug
        });
      }

      const refreshed = await send("admin", "get", {
        email: selected.email
      });

      selected = refreshed;
      admins = admins.map(a => a.email === refreshed.email ? refreshed : a);
    } catch (err) {
      selected = previous;
      admins = admins.map(a => a.email === previous.email ? previous : a);
      error = err.message || "Unable to update course access.";
    }
  }

  async function setAllCourses(checked) {
    if (!selected) return;

    const current = parseSlugs(selected.courseSlugs);
    const desired = checked ? courses.map(c => c.slug) : [];
    const changes = checked
      ? desired.filter(slug => !current.includes(slug))
      : current.filter(slug => desired.includes(slug));

    for (const slug of changes) {
      await toggleCourse(slug, checked);
    }
  }
</script>

<svelte:head>
  <title>Administrators | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  {#if loading}
    <div class="state">Loading administrators...</div>
  {:else if authorized === false}
    <div class="error-panel">
      <h2>Access denied</h2>
      <p>{error}</p>
    </div>
  {:else}
    <header class="page-header">
      <div>
        <div class="eyebrow">PLATFORM MANAGEMENT</div>
        <h1>Administrators</h1>
        <p>Manage administrator accounts and their course access.</p>
      </div>
      <button class="primary" onclick={newAdmin}>+ New Admin</button>
    </header>

    <section class="summary">
      <div class="summary-card">
        <span>Total Administrators</span>
        <strong>{admins.length}</strong>
      </div>
      <div class="summary-card">
        <span>Active Administrators</span>
        <strong>{admins.filter(a => a.isActive).length}</strong>
      </div>
      <div class="summary-card">
        <span>Available Courses</span>
        <strong>{courses.length}</strong>
      </div>
    </section>

   {#if error}
  <div class="error-message">{error}</div>
{:else if success}
  <div class="success-message">
    <span>✓</span> {success}
  </div>
{/if}

    <div class="admin-grid">
      <section class="panel admin-list">
        <div class="panel-heading">
          <h2>Administrators</h2>
          <span>{admins.length} accounts</span>
        </div>

        <button class="new-button" onclick={newAdmin}>+ Create New Administrator</button>

        {#each admins as admin}
          <button
            class="admin-item"
            class:selected={selected?.email === admin.email}
            onclick={() => selectAdmin(admin)}
          >
            <span class="avatar">{admin.email.charAt(0).toUpperCase()}</span>
            <span class="admin-info">
              <strong>{admin.email}</strong>
              <small>{admin.role} · {parseSlugs(admin.courseSlugs).length} courses</small>
            </span>
            <span class:inactive={!admin.isActive} class="status-dot"></span>
          </button>
        {/each}
      </section>

      <section class="panel editor">
        <div class="panel-heading">
          <div>
            <h2>{selected ? "Edit Administrator" : "New Administrator"}</h2>
            <p>{selected ? "Manage account and course access." : "Create a new administrator account."}</p>
          </div>
          {#if selected}
            <span class="role-badge">{selected.role}</span>
          {/if}
        </div>

        <label>
          Email Address
          <input type="email" bind:value={email} disabled={!!selected} placeholder="admin@example.com"/>
        </label>

        <label>
          Password
          <input type="password" bind:value={password} placeholder={selected ? "Leave blank to keep unchanged" : "Enter password"}/>
          {#if selected}
            <small class="hint">Leave blank to keep the existing password.</small>
          {/if}
        </label>

        {#if selected}
          {#if selected.role === "SUPER_ADMIN"}
            <div class="super-note">
              <strong>Super Administrator</strong>
              <span>Super Admin role is managed through the administration script. Course access can be managed here.</span>
            </div>
          {/if}

          <label class="active-toggle">
            <input type="checkbox" bind:checked={isActive}/>
            Active account
          </label>
        {/if}

        <div class="actions">
          <button class="primary" onclick={saveAdmin} disabled={saving}>
            {saving ? "Saving..." : selected ? "Save Changes" : "Create Administrator"}
          </button>
          {#if selected}
            <button class="danger" onclick={deleteAdmin}>Delete</button>
          {/if}
        </div>

        {#if selected}
          <div class="course-access">
            <div class="panel-heading">
              <div>
                <h2>Course Access</h2>
                <p>Select which courses this administrator can manage.</p>
              </div>
              <span class="count-badge">{assignedSlugs.size} / {courses.length}</span>
            </div>

            <div class="course-actions">
              <button onclick={() => setAllCourses(true)}>Select All</button>
              <button onclick={() => setAllCourses(false)}>Clear All</button>
            </div>

            <div class="course-list">
              {#each courses as course (course.slug)}
                <label class="course-item">
                  <input
                    type="checkbox"
                    checked={assignedSlugs.has(course.slug)}
                    onchange={e => toggleCourse(course.slug, e.currentTarget.checked)}
                  />
                  <span class="course-info">
                    <strong>{course.title}</strong>
                    <small>{course.slug}</small>
                  </span>
                  <span class:assigned={assignedSlugs.has(course.slug)} class="course-status">
                    {assignedSlugs.has(course.slug) ? "Assigned" : "Not assigned"}
                  </span>
                </label>
              {/each}
            </div>
          </div>
        {/if}
      </section>
    </div>
  {/if}
</div>

<style>
.success-message {
  padding: 14px 16px;
  margin-bottom: 16px;
  border: 1px solid #426e55;
  border-radius: 7px;
  background: #24372b;
  color: #a5d5b3;
  font-size: 13px;
}
.success-message span {
  font-weight: 800;
  margin-right: 7px;
}
  .page { min-height:100%; padding:28px; background:#211d1e; color:#eee5e6; }
  .page-header { display:flex; justify-content:space-between; align-items:center; gap:20px; margin-bottom:24px; }
  .eyebrow { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1.5px; }
  h1 { margin:7px 0; color:#f1dadd; font-size:26px; }
  .page-header p,.panel-heading p { margin:5px 0 0; color:#a7979a; font-size:12px; }
  h2 { margin:0; color:#eee1e3; font-size:16px; }
  .primary,.new-button { padding:10px 15px; border:1px solid #75434a; border-radius:7px; background:#512b30; color:#f4dfe1; font-size:12px; font-weight:700; cursor:pointer; }
  .primary:hover,.new-button:hover { background:#693840; }
  button:disabled { opacity:.55; cursor:not-allowed; }
  .summary { display:grid; grid-template-columns:repeat(3,minmax(0,180px)); gap:14px; margin-bottom:24px; }
  .summary-card { display:flex; flex-direction:column; gap:8px; padding:16px 18px; border:1px solid #403638; border-radius:9px; background:#292426; }
  .summary-card span { color:#a7979a; font-size:12px; }
  .summary-card strong { color:#f1dadd; font-size:25px; }
  .admin-grid { display:grid; grid-template-columns:340px minmax(0,1fr); align-items:start; gap:18px; }
  .panel { min-width:0; padding:20px; border:1px solid #403638; border-radius:10px; background:#292426; }
  .panel-heading { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:17px; }
  .panel-heading > span { color:#a7979a; font-size:11px; }
  .new-button { width:100%; margin-bottom:12px; }
  .admin-item { display:flex; align-items:center; gap:11px; width:100%; padding:12px 8px; border:0; border-bottom:1px solid #403638; border-radius:6px; background:transparent; color:#eee5e6; text-align:left; cursor:pointer; }
  .admin-item:hover,.admin-item.selected { background:#3c292d; }
  .avatar { display:grid; place-items:center; width:34px; height:34px; flex-shrink:0; border-radius:50%; background:#56343a; color:#e6a0a5; font-weight:700; }
  .admin-info,.course-info { display:flex; flex:1; min-width:0; flex-direction:column; gap:4px; }
  .admin-info strong,.course-info strong { overflow:hidden; color:#eee5e6; font-size:12px; text-overflow:ellipsis; }
  .admin-info small,.course-info small { color:#a7979a; font-size:10px; }
  .status-dot { width:7px; height:7px; flex-shrink:0; border-radius:50%; background:#82b89a; }
  .status-dot.inactive { background:#bd6972; }
  .editor label { display:block; margin-bottom:17px; color:#d9c6c9; font-size:12px; font-weight:600; }
  input[type="email"],input[type="password"] { display:block; width:100%; margin-top:7px; padding:11px 12px; border:1px solid #493b3e; border-radius:7px; outline:none; background:#211d1e; color:#eee5e6; font-size:13px; }
  input:focus { border-color:#b76570; }
  input:disabled { opacity:.6; }
  input::placeholder { color:#887b7e; }
  .hint { display:block; margin-top:6px; color:#a7979a; font-size:10px; font-weight:400; }
  .active-toggle { display:flex!important; align-items:center; gap:10px; }
  input[type="checkbox"] { width:16px; height:16px; accent-color:#bd6972; cursor:pointer; }
  .super-note { display:flex; flex-direction:column; gap:5px; margin:5px 0 18px; padding:12px; border:1px solid #75434a; border-radius:7px; background:#38272b; }
  .super-note strong { color:#e6a0a5; font-size:12px; }
  .super-note span { color:#bba5a8; font-size:11px; }
  .role-badge,.count-badge { padding:5px 9px; border-radius:5px; background:#482d32; color:#df929a!important; font-size:10px!important; }
  .actions { display:flex; flex-wrap:wrap; gap:9px; margin:20px 0 24px; }
  .danger { padding:9px 14px; border:1px solid #98515b; border-radius:7px; background:transparent; color:#e39ba2; cursor:pointer; }
  .danger:hover { background:#48272c; }
  .course-access { padding-top:20px; border-top:1px solid #493b3e; }
  .course-actions { display:flex; gap:8px; margin-bottom:12px; }
  .course-actions button { padding:6px 10px; border:1px solid #493b3e; border-radius:5px; background:#211d1e; color:#d9b5b9; font-size:11px; cursor:pointer; }
  .course-actions button:hover { border-color:#99545c; }
  .course-list { display:flex; flex-direction:column; gap:7px; max-height:440px; overflow-y:auto; }
  .course-item { display:flex!important; align-items:center; gap:11px; margin:0!important; padding:11px; border:1px solid #403638; border-radius:7px; background:#211d1e; cursor:pointer; }
  .course-item:hover { border-color:#75434a; }
  .course-status { color:#a7979a; font-size:10px; }
  .course-status.assigned { color:#91c4a4; }
  .state { padding:60px 20px; color:#d17b84; text-align:center; }
  .error-panel,.error-message { padding:16px; border:1px solid #75434a; border-radius:7px; background:#38272b; color:#e6a0a5; }
  .error-message { margin-bottom:16px; }
  @media(max-width:900px) { .admin-grid { grid-template-columns:1fr; } }
  @media(max-width:600px) { .page { padding:16px; } .page-header { align-items:flex-start; flex-direction:column; } .summary { grid-template-columns:1fr 1fr; } }
</style>
