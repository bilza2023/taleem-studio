<script>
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
	const isSignin = $derived(path === "/super/signin");
	const pageTitle = $derived(path === "/super" ? "Dashboard" : path.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ").replace(/\b\w/g, c => c.toUpperCase()));

	$effect(() => {
		const currentPath = path;
		let cancelled = false;

		if (currentPath === "/super/signin") {
			admin = null;
			authed = false;
			loading = false;
			return;
		}

		loading = true;

		async function verify() {
			try {
				const result = await send("super.account", "getProfile", {});
				if (cancelled) return;
				admin = result?.admin ?? result;
				authed = !!admin?.isSuper;
			} catch (error) {
				if (cancelled) return;
				console.error("Super authentication failed:", error);
				admin = null;
				authed = false;
			} finally {
				if (!cancelled) loading = false;
			}

			if (!cancelled && !authed) {
				localStorage.removeItem("taleem-admin-token");
				localStorage.removeItem("taleem-admin-email");
				goto("/super/signin");
			}
		}

		verify();
		return () => { cancelled = true; };
	});

	function logout() {
		localStorage.removeItem("taleem-admin-token");
		localStorage.removeItem("taleem-admin-email");
		admin = null;
		authed = false;
		window.dispatchEvent(new Event("adminAuthChanged"));
		goto("/super/signin");
	}
</script>

{#if isSignin}
	{@render children()}
{:else if loading}
	<div class="loading">Verifying authentication...</div>
{:else if authed}
	<div class="super-shell">
		<aside class:collapsed>
			<SuperSidebar currentPath={path} {collapsed}/>
		</aside>
		<div class="super-main">
			<SuperNavbar title={pageTitle} {collapsed} {admin}
				onToggleSidebar={() => collapsed = !collapsed}
				onLogout={logout}/>
			<main class="workspace">
				{@render children()}
			</main>
		</div>
	</div>
{/if}

<style>
	.super-shell {
		--surface: #292426;
		--background: #211d1e;
		--border: #403537;
		--text: #ffffff;
		--muted: #af9fa2;
		--accent: #713c46;
		display: flex;
		height: 100dvh;
		overflow: hidden;
		background: var(--background);
		color: var(--text);
	}
	aside {
		width: 240px;
		flex-shrink: 0;
		background: var(--surface);
		border-right: 1px solid var(--border);
		overflow-y: auto;
	}
	aside.collapsed { width: 64px; }
	.super-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.workspace {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	.loading {
		display: grid;
		place-items: center;
		min-height: 100dvh;
		background: #211d1e;
		color: white;
	}
</style>