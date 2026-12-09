
<script>
  import SuperNavItem from "./SuperNavItem.svelte";

  export let title = "";
  export let items = [];
  export let currentPath = "";
  export let collapsed = false;
</script>

<section class="nav-section">
  {#if !collapsed}
    <div class="section-title">{title}</div>
  {:else}
    <div class="section-divider"></div>
  {/if}

  {#each items as item (item.href)}
    <SuperNavItem
      href={item.href}
      label={item.label}
      active={currentPath === item.href}
      {collapsed}
    >
      <svelte:fragment slot="icon">
        {#if item.icon}
          <span class="icon-text">{item.icon}</span>
        {/if}
      </svelte:fragment>
    </SuperNavItem>
  {/each}
</section>

<style>
  .nav-section { margin: 14px 0 20px; }
  .section-title {
    padding: 0 20px 8px;
    color: #9b7478;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
  }
  .section-divider {
    height: 1px;
    margin: 12px 16px;
    background: #3b3032;
  }
  .icon-text { font-size: 17px; line-height: 1; }
</style>
