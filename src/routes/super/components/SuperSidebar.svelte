<script>
	let { currentPath = "/super", collapsed = false } = $props();

	const items = [
		{ label: "Dashboard", href: "/super", icon: "⌂" },
		{ label: "Syllabus", href: "/super/syllabus", icon: "📚" },
		{ label: "Production", href: "/super/production", icon: "⚙" },
		{ label: "Teachers", href: "/super/teachers", icon: "♙" },
		{ label: "Media", href: "/super/media", icon: "▧" }
	];

	const isActive = (href) => currentPath === href ||
		(href !== "/super" && currentPath.startsWith(href + "/"));
</script>

<div class="sidebar" class:collapsed>
	<div class="brand">
		<strong>{collapsed ? "T" : "TALEEM"}</strong>
		{#if !collapsed}<span>SUPER</span>{/if}
	</div>

	<nav>
		{#each items as item}
			<a href={item.href} class:active={isActive(item.href)}
				aria-current={isActive(item.href) ? "page" : undefined}
				title={item.label}>
				<span class="icon">{item.icon}</span>
				{#if !collapsed}<span>{item.label}</span>{/if}
			</a>
		{/each}
	</nav>
</div>

<style>
	.sidebar { display:flex; flex-direction:column; height:100%; }
	.brand {
		padding:25px 20px; border-bottom:1px solid var(--border);
		display:flex; flex-direction:column; gap:4px;
	}
	.brand strong { color:#d6a0a8; letter-spacing:3px; font-size:23px; }
	.brand span { color:var(--muted); font-size:10px; letter-spacing:4px; }
	nav { display:flex; flex-direction:column; gap:5px; padding:12px 8px; }
	a {
		display:flex; align-items:center; gap:12px; padding:12px;
		color:var(--muted); text-decoration:none; border-radius:6px;
		font-size:14px; white-space:nowrap;
	}
	a:hover { background:#352b2e; color:white; }
	a.active { background:var(--accent); color:white; }
	.icon { width:24px; flex-shrink:0; text-align:center; font-size:20px; }
	.collapsed .brand { padding:20px 0; align-items:center; }
	.collapsed a { justify-content:center; padding:12px 0; }
</style>