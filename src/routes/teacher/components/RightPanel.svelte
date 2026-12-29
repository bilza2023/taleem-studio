<script>
  let {
    open = false, title = "", width = "580px",
    onClose, children, footer
  } = $props();

  let dialog = $state(null);

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  function cancel(event) {
    event.preventDefault();
    onClose?.();
  }
</script>

<dialog bind:this={dialog} oncancel={cancel}
  style={`--panel-width:${width}`} aria-label={title}>

  <div class="panel">
    <header>
      <h2>{title}</h2>
      <button onclick={onClose} aria-label="Close panel">×</button>
    </header>

    <div class="body">
      {@render children?.()}
    </div>

    {#if footer}
      <footer>{@render footer()}</footer>
    {/if}
  </div>

</dialog>

<style>
  dialog {
    position:fixed; inset:0 0 0 auto;
    width:var(--panel-width); max-width:100vw;
    height:100dvh; max-height:100dvh; margin:0;
    padding:0; border:0; border-left:1px solid var(--teacher-border);
    background:var(--teacher-surface); color:var(--teacher-text);
    box-shadow:-15px 0 60px rgba(0,0,0,.12);
  }

  dialog::backdrop { background:rgba(15,23,42,.35); backdrop-filter:blur(2px); }

  .panel { display:flex; flex-direction:column; height:100%; }

  header {
    display:flex; justify-content:space-between; align-items:center;
    gap:15px; padding:22px 26px; border-bottom:1px solid var(--teacher-border);
  }

  h2 { margin:0; color:var(--teacher-text); font-size:20px; font-weight:700; }

  button {
    display:grid; place-items:center; width:32px; height:32px;
    padding:0; margin:0; font-size:23px; line-height:1;
    border:1px solid var(--teacher-border); border-radius:7px;
    background:var(--teacher-bg); color:var(--teacher-muted); cursor:pointer;
  }

  .body { flex:1; min-height:0; overflow-y:auto; padding:26px; }

  footer { padding:18px 26px; border-top:1px solid var(--teacher-border); }

  @media(max-width:600px) {
    header,.body,footer { padding:18px; }
  }
</style>