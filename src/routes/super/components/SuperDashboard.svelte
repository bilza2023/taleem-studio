
<script>
  export let stats = {
    courses: null,
    administrators: null,
    content: null,
    students: null
  };

  export let admin = null;

  const metrics = [
    { label: "Total Courses", key: "courses", icon: "▤" },
    { label: "Administrators", key: "administrators", icon: "♙" },
    { label: "Content Items", key: "content", icon: "▧" },
    { label: "Students", key: "students", icon: "♧" }
  ];

  const sections = [
    { title: "Course Management", description: "Create courses and manage their configuration.", href: "/super/courses", icon: "▤" },
    { title: "Administrator Management", description: "Manage platform administrators and their permissions.", href: "/super/admins", icon: "♙" },
    { title: "Content Structure", description: "Manage chapters, groups and course organization.", href: "/super/structure", icon: "▦" },
    { title: "Asset Management", description: "Inspect and manage platform-wide assets.", href: "/super/assets", icon: "▣" }
  ];
</script>

<div class="dashboard">
  <div class="welcome">
    <div>
      <div class="eyebrow">PLATFORM CONTROL CENTER</div>
      <h1>Welcome back{admin?.name ? `, ${admin.name}` : ""}.</h1>
      <p>Here's an overview of your Taleem platform.</p>
    </div>
    <div class="welcome-mark">T</div>
  </div>

  <section class="metrics">
    {#each metrics as metric}
      <div class="metric-card">
        <div class="metric-icon">{metric.icon}</div>
        <div class="metric-value">{stats[metric.key] ?? "—"}</div>
        <div class="metric-label">{metric.label}</div>
      </div>
    {/each}
  </section>

  <section class="management">
    <div class="section-heading">
      <h2>Platform Management</h2>
      <p>Manage the core areas of Taleem.</p>
    </div>

    <div class="management-grid">
      {#each sections as section}
        <a class="management-card" href={section.href}>
          <div class="management-icon">{section.icon}</div>
          <div class="management-content">
            <h3>{section.title}</h3>
            <p>{section.description}</p>
          </div>
          <span class="arrow">→</span>
        </a>
      {/each}
    </div>
  </section>
</div>

<style>

.dashboard { padding: 28px; max-width: 1400px; margin: auto; color: #eee5e6; }

.welcome {
  min-height: 150px; padding: 28px 32px; border-radius: 12px;
  background: linear-gradient(115deg, #49272c, #713b43);
  color: white; display: flex; align-items: center;
  justify-content: space-between; overflow: hidden;
}
.eyebrow { color: #e6adb2; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; }
h1 { margin: 10px 0 6px; font-size: 25px; font-weight: 700; }
.welcome p { margin: 0; color: #e5c6c9; font-size: 13px; }
.welcome-mark { font-size: 100px; line-height: 1; font-weight: 900; color: #ffffff18; }

.metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 24px 0 34px; }
.metric-card {
  padding: 20px; border: 1px solid #403638; border-radius: 10px;
  background: #292426; box-shadow: 0 2px 8px #0003;
}
.metric-icon { color: #d17b84; font-size: 22px; }
.metric-value { margin-top: 13px; font-size: 27px; font-weight: 750; color: #f1dadd; }
.metric-label { margin-top: 3px; font-size: 12px; color: #aa999c; }

.section-heading { margin-bottom: 16px; }
h2 { margin: 0 0 5px; font-size: 17px; color: #eee1e3; }
.section-heading p { margin: 0; font-size: 12px; color: #a7979a; }

.management-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.management-card {
  display: flex; align-items: center; gap: 16px; padding: 19px;
  border: 1px solid #403638; border-radius: 10px;
  background: #292426; color: inherit; text-decoration: none;
  transition: border-color .18s, box-shadow .18s, transform .18s;
}
.management-card:hover { border-color: #99545c; box-shadow: 0 5px 16px #0004; transform: translateY(-2px); }
.management-icon {
  width: 42px; height: 42px; min-width: 42px; border-radius: 9px;
  display: grid; place-items: center; background: #482d32;
  color: #df929a; font-size: 21px;
}
.management-content { flex: 1; }
h3 { margin: 0 0 5px; font-size: 13px; color: #ead9db; }
.management-content p { margin: 0; font-size: 11px; color: #a7979a; line-height: 1.5; }
.arrow { color: #d17b84; font-size: 20px; }

@media (max-width: 850px) {
  .metrics { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 600px) {
  .dashboard { padding: 16px; }
  .welcome { padding: 22px; }
  h1 { font-size: 20px; }
  .welcome-mark { font-size: 65px; }
  .management-grid { grid-template-columns: 1fr; }
}

</style>
