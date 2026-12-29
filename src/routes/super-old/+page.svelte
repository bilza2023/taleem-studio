<script>
  import { onMount } from "svelte";
  import { send } from "$lib/send";

  export let stats = { courses: null, administrators: null, content: null, students: null };
  export let admin = null;

  let courses = [];
  let loadingCourses = true;
  let courseError = "";

  const metrics = [
    { label: "Courses", key: "courses", icon: "📚", href: "/super/courses" },
    { label: "Students", key: "students", icon: "🎓", href: "/super/courses" },
    { label: "Administrators", key: "administrators", icon: "👥", href: "/super/admins" },
    { label: "Shared Assets", key: "content", icon: "🗂️", href: "/super/assets/images" }
  ];

  const actions = [
    { label: "Create Course", description: "Set up a new course", icon: "➕", href: "/super/create/course" },
    { label: "Upload Image", description: "Add a shared image", icon: "🖼️", href: "/super/create/image" },
    { label: "Upload Audio", description: "Add an audio resource", icon: "🎵", href: "/super/create/audio" },
    { label: "Upload SVG", description: "Add a vector graphic", icon: "✏️", href: "/super/create/svg" }
  ];

  async function loadCourses() {
    loadingCourses = true;
    courseError = "";
    try {
      courses = await send("course", "list", {});
    } catch (error) {
      console.error(error);
      courseError = error.message || "Unable to load courses.";
    } finally {
      loadingCourses = false;
    }
  }

  function manageLibrary(slug) {
    return `/super/course?course=${encodeURIComponent(slug)}`;
  }

  onMount(loadCourses);
</script>

<div class="dashboard">
  <section class="welcome">
    <div class="welcome-content">
      <div class="eyebrow">TALEEM · PLATFORM CONTROL</div>
      <h1>Good to see you{admin?.name ? `, ${admin.name}` : ""}.</h1>
      <p>Your platform, your control room. Here's what's happening.</p>
    </div>
    <div class="welcome-badge">T</div>
  </section>

  <section class="metrics">
    {#each metrics as metric}
      <a class="metric-card" href={metric.href}>
        <div class="metric-top">
          <span class="metric-icon">{metric.icon}</span>
          <span class="metric-arrow">↗</span>
        </div>
        <div class="metric-value">{stats[metric.key] ?? "—"}</div>
        <div class="metric-label">{metric.label}</div>
      </a>
    {/each}
  </section>

  <section class="section">
    <div class="section-heading">
      <div>
        <div class="eyebrow">GET THINGS DONE</div>
        <h2>Quick Actions</h2>
        <p>Frequently used platform operations.</p>
      </div>
    </div>

    <div class="actions-grid">
      {#each actions as action}
        <a class="action-card" href={action.href}>
          <span class="action-icon">{action.icon}</span>
          <span class="action-text">
            <strong>{action.label}</strong>
            <small>{action.description}</small>
          </span>
          <span class="action-arrow">→</span>
        </a>
      {/each}
    </div>
  </section>

  <!-- COURSES -->
  <section class="section">
    <div class="section-heading">
      <div>
        <div class="eyebrow">PLATFORM CONTENT</div>
        <h2>Courses</h2>
        <p>Select a course to manage its library.</p>
      </div>
    </div>

    {#if loadingCourses}
      <p class="state">Loading courses...</p>
    {:else if courseError}
      <p class="error">{courseError}</p>
    {:else if courses.length === 0}
      <p class="state">No courses available.</p>
    {:else}
      <div class="course-grid">
        {#each courses as course (course.slug)}
          <a class="course-card" href={manageLibrary(course.slug)}>
            <span class="course-info">
              <strong>{course.title || course.slug}</strong>
              <small>{course.slug}</small>
            </span>
            <span class="course-arrow">→</span>
          </a>
        {/each}
      </div>
    {/if}
  </section>

  <footer class="dashboard-footer">
    <span><span class="status-dot"></span> Taleem Platform Control</span>
    <span>SUPER ADMIN</span>
  </footer>
</div>

<style>
  .dashboard{max-width:1500px;margin:auto;padding:28px;color:#eee5e6}
  .welcome{min-height:145px;padding:28px 32px;border:1px solid #75434a;border-radius:12px;background:linear-gradient(110deg,#3e2529,#592f35 65%,#713b43);display:flex;align-items:center;justify-content:space-between;overflow:hidden}
  .eyebrow{color:#cf858d;font-size:9px;font-weight:800;letter-spacing:1.6px}
  h1{margin:10px 0 7px;font-size:26px;font-weight:750;color:#fff}
  .welcome p{margin:0;color:#d4b9bc;font-size:12px}
  .welcome-badge{width:90px;height:90px;display:grid;place-items:center;border:1px solid #ffffff20;border-radius:50%;color:#ffffff30;font-size:65px;font-weight:900}
  .metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:22px 0 32px}
  .metric-card{padding:17px 19px;border:1px solid #403638;border-radius:9px;background:#292426;text-decoration:none;color:inherit;transition:.18s}
  .metric-card:hover{border-color:#99545c;transform:translateY(-2px)}
  .metric-top{display:flex;justify-content:space-between;align-items:center}
  .metric-icon{font-size:20px}
  .metric-arrow{color:#92777b;font-size:15px}
  .metric-value{margin-top:13px;font-size:27px;font-weight:750;color:#f1dadd}
  .metric-label{margin-top:3px;font-size:11px;color:#aa999c}
  .section{margin-top:30px}
  .section-heading{margin-bottom:14px}
  h2{margin:5px 0;font-size:17px;color:#eee1e3}
  .section-heading p{margin:0;color:#a7979a;font-size:11px}
  .actions-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
  .action-card{min-height:82px;padding:15px;display:flex;align-items:center;gap:12px;border:1px solid #574044;border-radius:9px;background:#302528;color:inherit;text-decoration:none;transition:.18s}
  .action-card:hover{border-color:#bd6972;background:#392a2e;transform:translateY(-2px)}
  .action-icon{width:38px;height:38px;min-width:38px;display:grid;place-items:center;border-radius:8px;background:#482d32;font-size:19px}
  .action-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
  .action-text strong{font-size:12px;color:#ead9db}
  .action-text small{font-size:10px;color:#a7979a;line-height:1.45}
  .action-arrow{color:#c77a83;font-size:18px}

  /* Course list */
  .course-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
  .course-card{min-height:65px;padding:13px 17px;display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #403638;border-radius:9px;background:#292426;color:inherit;text-decoration:none;transition:.18s}
  .course-card:hover{border-color:#99545c;background:#302729}
  .course-info{display:flex;flex-direction:column;gap:5px;min-width:0}
  .course-info strong{font-size:12px;color:#ead9db}
  .course-info small{font-size:10px;color:#a7979a}
  .course-arrow{font-size:19px;color:#c77a83}
  .state,.error{padding:15px;color:#a7979a;font-size:12px}
  .error{color:#e5a0a5}

  .dashboard-footer{margin-top:32px;padding-top:15px;border-top:1px solid #382d2f;display:flex;justify-content:space-between;color:#927f82;font-size:9px;letter-spacing:1px}
  .dashboard-footer span:first-child{display:flex;align-items:center;gap:8px}
  .status-dot{width:7px;height:7px;border-radius:50%;background:#6ba783}

  @media(max-width:1000px){.actions-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:750px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.course-grid{grid-template-columns:1fr}}
  @media(max-width:520px){.dashboard{padding:16px}.welcome{padding:22px}.welcome-badge{width:55px;height:55px;font-size:40px}h1{font-size:21px}.actions-grid{grid-template-columns:1fr}}
</style>