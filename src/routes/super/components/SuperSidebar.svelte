
<script>
  import SuperNavSection from "./SuperNavSection.svelte";

  export let currentPath = "/super";
  export let collapsed = false;

  const navigation = [
    {
      title: "Overview",
      items: [
        { label: "Dashboard", href: "/super", icon: "📈" }
      ]
    },
    {
      title: "Platform",
      items: [
        { label: "Courses", href: "/super/courses", icon: "📚" },
        { label: "Create Course", href: "/super/create/course", icon: "➕" },
        { label: "Administrators", href: "/super/admins", icon: "💼" }
      ]
    },
    {
      title: "Assets",
      items: [
        { label: "Images", href: "/super/assets/images", icon: "🖼️" },
        { label: "Svgs", href: "/super/assets/svgs", icon: "📟" },
        { label: "Audio", href: "/super/assets/audio", icon: "🎵" }
      ]
    },
    {
      title: "Operations",
      items: [
        { label: "Subscriptions", href: "/super/subscriptions", icon: "⏱️" },
        { label: "Notifications", href: "/super/notifications", icon: "🔔" }
      ]
    },
    {
      title: "Insights",
      items: [
        { label: "Analytics", href: "/super/analytics", icon: "📊" },
        { label: "Ratings & Feedback", href: "/super/ratings", icon: "⭐" },
        { label: "Summary", href: "/super/summary", icon: "📋" },
        { label: "Inquiries", href: "/super/inquiries", icon: "📧" },
        { label: "Docs", href: "/super/docs", icon: "📚" }
      ]
    }
  ];
</script>

<aside class:collapsed class="super-sidebar">
  <div class="sidebar-brand">
    {#if !collapsed}
      <span class="brand-name">TALEEM</span>
      <span class="brand-tag">SUPER ADMIN</span>
    {:else}
      <span class="brand-mark">T</span>
    {/if}
  </div>

  <nav>
    {#each navigation as section (section.title)}
      <SuperNavSection
        title={section.title}
        items={section.items}
        {currentPath}
        {collapsed}
      />
    {/each}
  </nav>

  <div class="sidebar-footer">
    <span class="status-dot"></span>
    {#if !collapsed}
      <span>Platform Control</span>
    {/if}
  </div>
</aside>

<style>
  .super-sidebar {
    width: 250px;
    min-width: 250px;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #211d1e;
    border-right: 1px solid #382d2f;
    color: #ddd;
    transition: width .2s, min-width .2s;
    overflow: hidden;
  }

  .super-sidebar.collapsed {
    width: 68px;
    min-width: 68px;
  }

  .sidebar-brand {
    min-height: 68px;
    padding: 14px 20px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    border-bottom: 1px solid #382d2f;
  }

  .brand-name {
    color: #e6a0a5;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 2px;
  }

  .brand-tag {
    color: #a8797e;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 1.5px;
    margin-top: 3px;
  }

  .brand-mark {
    color: #e6a0a5;
    font-size: 25px;
    font-weight: 800;
  }

  nav {
    flex: 1;
    overflow-y: auto;
    padding-top: 5px;
  }

  .sidebar-footer {
    min-height: 48px;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 0 20px;
    border-top: 1px solid #382d2f;
    color: #9b8588;
    font-size: 11px;
  }

  .status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #bd6972;
  }

  .collapsed .sidebar-brand {
    align-items: center;
    padding: 14px 0;
  }

  .collapsed .sidebar-footer {
    justify-content: center;
    padding: 0;
  }
</style>
