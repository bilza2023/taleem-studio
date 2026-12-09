
<script>
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { send } from "$lib/send";
  import SuperNavbar from "./components/SuperNavbar.svelte";
  import SuperSidebar from "./components/SuperSidebar.svelte";

  let { children } = $props();

  let admin = $state(null);
  let authed = $state(false);
  let loading = $state(true);
  let collapsed = $state(false);

  const path = $derived(page.url.pathname);
  const pageTitle = $derived(
    path === "/super" ? "Dashboard" :
    path.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ").replace(/\b\w/g, c => c.toUpperCase()) || "Super Admin"
  );

  onMount(async () => {
    try {
      const result = await send("admin", "me", {});
      admin = result?.admin ?? result;
      authed = !!admin && !!admin.isSuper;
    } catch (error) {
      console.error("Super Admin authentication failed:", error);
      authed = false;
    } finally {
      loading = false;
    }

    if (!authed) goto("/admin/signin");
  });

  async function logout() {
    try {
      await send("admin", "logout", {});
    } catch (error) {
      console.error("Logout failed:", error);
    }
    admin = null;
    authed = false;
    goto("/admin/signin");
  }
</script>

<svelte:head>
  <title>{pageTitle} | Taleem Super Admin</title>
</svelte:head>

{#if loading}
  <div class="loading">Loading Super Admin...</div>
{:else if authed}
  <div class="super-shell">
    <SuperSidebar currentPath={path} {collapsed} />

    <div class="super-main">
      <SuperNavbar
        title={pageTitle}
        {collapsed}
        {admin}
        onToggleSidebar={() => collapsed = !collapsed}
        onLogout={logout}
      />

      <main class="super-content">
        {@render children()}
      </main>
    </div>
  </div>
{/if}

<style>
  :global(*) {
    box-sizing: border-box;
  }

  :global(html),
  :global(body) {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #211d1e;
    color: #eee5e6;
  }

  .super-shell {
    display: flex;
    width: 100%;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: #211d1e;
  }

  .super-main {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #211d1e;
  }

  .super-content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    background: #211d1e;
    color: #eee5e6;
  }

  .loading {
    width: 100%;
    height: 100vh;
    display: grid;
    place-items: center;
    background: #211d1e;
    color: #d17b84;
    font-size: 14px;
  }

  @media (max-width: 700px) {
    .super-shell {
      position: relative;
    }
  }
</style>
