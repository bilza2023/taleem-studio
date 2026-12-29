<script>
  let { theme = "light", onChange } = $props();
</script>

<div class="toggle" aria-label="Workspace theme">
  <button class:active={theme === "light"}
    onclick={() => onChange("light")}
    aria-label="Light theme" aria-pressed={theme === "light"}
    title="Light theme">☀</button>

  <button class:active={theme === "dark"}
    onclick={() => onChange("dark")}
    aria-label="Dark theme" aria-pressed={theme === "dark"}
    title="Dark theme">☾</button>
</div>

<style>
  .toggle {
    display:flex; align-items:center; gap:3px;
    background:var(--teacher-bg); border:1px solid var(--teacher-border);
    border-radius:9px; padding:3px;
  }

  button {
    display:grid; place-items:center; width:32px; height:32px;
    margin:0; padding:0; border:0; background:transparent;
    color:var(--teacher-muted); font-size:18px;
    border-radius:6px; cursor:pointer; line-height:1;
  }

  button.active {
    background:var(--teacher-surface); color:var(--teacher-accent);
    box-shadow:0 1px 4px rgba(0,0,0,.09);
  }
</style>