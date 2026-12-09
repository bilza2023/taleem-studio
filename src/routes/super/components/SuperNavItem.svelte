
<script>
  export let href = "/";
  export let label = "";
  export let active = false;
  export let collapsed = false;
</script>

<a class:active href={href} class="nav-item" title={collapsed ? label : undefined}>
  <span class="nav-icon"><slot name="icon" /></span>
  {#if !collapsed}
    <span class="nav-label">{label}</span>
  {/if}
</a>

<style>
  .nav-item {
    display: flex; align-items: center; gap: 12px;
    padding: 10px 13px; margin: 2px 8px;
    border-radius: 8px; color: #a8a8ad;
    text-decoration: none; font-size: 14px;
    transition: background .18s, color .18s;
  }
  .nav-item:hover { background: #342326; color: #f0c5c8; }
  .nav-item.active {
    background: #512b30; color: #fff;
    box-shadow: inset 3px 0 #c75b65;
  }
  .nav-icon {
    width: 20px; min-width: 20px; height: 20px;
    display: flex; align-items: center; justify-content: center;
  }
  .nav-label { white-space: nowrap; overflow: hidden; }
</style>
