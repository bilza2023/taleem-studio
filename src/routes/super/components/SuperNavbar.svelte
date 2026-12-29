<script>
	let {
		title = "Dashboard",
		collapsed = false,
		admin = null,
		onToggleSidebar = () => {},
		onLogout = () => {}
	} = $props();
</script>

<header class="navbar">
	<div class="left">
		<button class="toggle" onclick={onToggleSidebar}
			aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>☰</button>
		<strong>{title}</strong>
	</div>

	<div class="right">
		<div class="avatar">{admin?.email?.charAt(0).toUpperCase() || "S"}</div>
		<div class="account">
			<strong>Super Admin</strong>
			<small>{admin?.email || ""}</small>
		</div>
		<button class="logout" onclick={onLogout}>Sign out</button>
	</div>
</header>

<style>
	.navbar {
		display:flex; align-items:center; justify-content:space-between;
		min-height:65px; padding:10px 22px; gap:15px;
		background:var(--surface); border-bottom:1px solid var(--border);
	}
	.left,.right { display:flex; align-items:center; gap:15px; }
	.left strong { font-size:17px; }
	button {
		width:auto; margin:0; padding:8px 12px; border-radius:6px;
		border:1px solid var(--border); background:transparent;
		color:var(--text); cursor:pointer; font-size:13px;
	}
	button:hover { background:var(--accent); }
	.toggle { font-size:18px; }
	.avatar {
		display:grid; place-items:center; width:35px; height:35px;
		border-radius:50%; background:var(--accent); color:white;
	}
	.account { display:flex; flex-direction:column; gap:2px; }
	.account strong { font-size:13px; }
	.account small { color:var(--muted); font-size:11px; }
	@media(max-width:600px) {
		.account { display:none; }
		.navbar { padding:10px; }
	}
</style>