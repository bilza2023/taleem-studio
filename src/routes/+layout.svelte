
<script>
    import { page } from "$app/state";
    import Navbar from "$lib/components/Navbar.svelte";
    import TaleemTheme from "$lib/taleem-player/themes/TaleemTheme.svelte";
    import { blueTheme } from "$lib/taleem-player/themes/index.js";

    let { children } = $props();

    const hideNavbar = $derived(
        page.url.pathname.startsWith("/player") ||
        page.url.pathname.startsWith("/admin") ||
        page.url.pathname.startsWith("/super") ||
        page.url.pathname.startsWith("/workspace")
    );
</script>

<TaleemTheme theme={blueTheme}>
    {#if !hideNavbar}
        <Navbar />
    {/if}
    <main>
        {@render children()}
    </main>
</TaleemTheme>

<style>
    :global(html), :global(body) {
        margin: 0;
        padding: 0;
        width: 100%;
        min-height: 100%;
        background: var(--theme-panel);
    }

    main {
        margin: 0;
        padding: 0;
        min-height: 100vh;
        background: var(--theme-panel);
    }
</style>
