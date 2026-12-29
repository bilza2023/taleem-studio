<script>
	let {
		open = false,
		title = "",
		width = "440px",
		onClose = () => {},
		children,
		footer
	} = $props();

	let dialog = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	function cancel(event) {
		event.preventDefault();
		onClose();
	}
</script>

<dialog bind:this={dialog} class="panel" style:--panel-width={width}
	aria-label={title} oncancel={cancel}>

	<header>
		<h2>{title}</h2>
		<button class="close" onclick={onClose} aria-label="Close panel">×</button>
	</header>

	<div class="body">
		{@render children?.()}
	</div>

	{#if footer}
		<footer>{@render footer()}</footer>
	{/if}
</dialog>

<style>
	.panel {
		position:fixed; inset:0 0 0 auto; margin:0; padding:0;
		width:min(var(--panel-width),100vw); max-width:none;
		height:100dvh; max-height:none; border:0;
		border-left:1px solid var(--border);
		background:var(--background); color:var(--text);
		box-shadow:-12px 0 40px #0005; border-radius:0;
	}
	.panel[open] { display:flex; flex-direction:column; }
	.panel::backdrop { background:#0006; }
	header,footer {
		flex-shrink:0; display:flex; align-items:center;
		justify-content:space-between; gap:12px; padding:18px 22px;
		background:var(--surface);
	}
	header { border-bottom:1px solid var(--border); }
	footer { border-top:1px solid var(--border); }
	h2 { margin:0; font-size:21px; color:var(--text); }
	.body { flex:1; min-height:0; overflow-y:auto; padding:22px; }
	.close {
		width:32px; height:32px; padding:0; margin:0;
		background:transparent; border:0; color:var(--text);
		font-size:26px; cursor:pointer;
	}
	.close:hover { background:var(--accent); border-radius:5px; }
</style>