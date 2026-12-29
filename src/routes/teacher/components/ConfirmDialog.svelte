<script>
  let {
    open = false, title = "", message = "",
    confirmLabel = "Confirm", danger = false, busy = false,
    onConfirm, onClose
  } = $props();

  let dialog = $state(null);

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  function cancel(event) {
    event.preventDefault();
    if (!busy) onClose?.();
  }
</script>

<dialog bind:this={dialog} oncancel={cancel} aria-label={title}>
  <div class="content">
    <div class="symbol" class:danger>{danger ? "!" : "✓"}</div>

    <h2>{title}</h2>
    <p>{message}</p>

    <div class="actions">
      <button class="cancel" onclick={onClose} disabled={busy}>Cancel</button>

      <button class="confirm" class:danger
        onclick={onConfirm} disabled={busy}>
        {busy ? "Processing..." : confirmLabel}
      </button>
    </div>
  </div>
</dialog>

<style>
  dialog {
    width:440px; max-width:calc(100vw - 32px);
    margin:auto; padding:0; border:1px solid var(--teacher-border);
    border-radius:14px; background:var(--teacher-surface);
    color:var(--teacher-text); box-shadow:0 20px 80px rgba(0,0,0,.15);
  }

  dialog::backdrop { background:rgba(15,23,42,.35); backdrop-filter:blur(2px); }

  .content { padding:28px; }

  .symbol {
    display:grid; place-items:center; width:45px; height:45px;
    background:var(--teacher-accent-soft); color:var(--teacher-accent);
    border-radius:12px; font-size:24px; font-weight:700; margin-bottom:20px;
  }

  .symbol.danger { background:var(--teacher-danger-soft); color:var(--teacher-danger); }

  h2 { margin:0 0 10px; color:var(--teacher-text); font-size:20px; }
  p { color:var(--teacher-muted); margin:0; font-size:14px; line-height:1.65; }

  .actions { display:flex; align-items:center; justify-content:flex-end; gap:10px; margin-top:26px; }

  button {
    width:auto; margin:0; padding:10px 15px; border-radius:7px;
    font-size:13px; font-weight:600; cursor:pointer;
  }

  .cancel {
    border:1px solid var(--teacher-border);
    background:var(--teacher-bg); color:var(--teacher-text);
  }

  .confirm { border:1px solid #4d5bcc; background:#4d5bcc; color:white; }
  .confirm.danger { background:#be4454; border-color:#be4454; }
  button:disabled { opacity:.5; cursor:not-allowed; }
</style>