<script>
	let {
		open = false,
		title = "Confirm action",
		message = "",
		confirmLabel = "Confirm",
		danger = false,
		busy = false,
		onConfirm = () => {},
		onClose = () => {}
	} = $props();

	let dialog = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	function cancel(event) {
		event.preventDefault();
		if (!busy) onClose();
	}
</script>

<dialog bind:this={dialog} class="confirmation" aria-label={title} oncancel={cancel}>
	<h2>{title}</h2>
	<p>{message}</p>

	<div class="actions">
		<button class="cancel" disabled={busy} onclick={onClose}>Cancel</button>
		<button class="confirm" class:danger disabled={busy} onclick={onConfirm}>
			{busy ? "Please wait..." : confirmLabel}
		</button>
	</div>
</dialog>

<style>
	.confirmation {
		width:min(420px, calc(100vw - 32px)); padding:24px;
		margin:auto; border:1px solid var(--border); border-radius:10px;
		background:var(--surface); color:var(--text);
		box-shadow:0 20px 60px #0006;
	}
	.confirmation::backdrop { background:#0009; }
	h2 { margin:0 0 12px; font-size:20px; color:var(--text); }
	p { color:var(--muted); font-size:14px; margin:0 0 24px; }
	.actions { display:flex; justify-content:flex-end; gap:10px; }
	button {
		width:auto; margin:0; padding:9px 15px; border-radius:6px;
		border:1px solid var(--border); color:white; cursor:pointer;
		font-size:13px;
	}
	.cancel { background:transparent; }
	.confirm { background:var(--accent); }
	.danger { background:#963c45; }
	button:disabled { opacity:.5; cursor:not-allowed; }
</style>