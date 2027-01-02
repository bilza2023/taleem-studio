<script>
  import { createEventDispatcher } from 'svelte';
  import { page } from '$app/stores';
  import { LayoutDashboard, Layers, Presentation, Mic, FileText, ListChecks, Images, Settings, PanelLeftClose, PanelLeftOpen, LogOut } from 'lucide-svelte';

  export let collapsed = false;
  export let user;
  export let navigation = [];
  export let secondaryNavigation = [];

  const dispatch = createEventDispatcher();
  const icons = { LayoutDashboard, Layers, Presentation, Mic, FileText, ListChecks, Images, Settings };

  const isActive = (path, href) => href === '/workspace'
    ? path === href
    : path === href || path.startsWith(href + '/');
</script>

<aside class:collapsed>
  <header>
    {#if !collapsed}
      <div class="brand">taleem<span>.</span><small>Workspace</small></div>
    {/if}
    <button class="toggle" on:click={() => collapsed = !collapsed}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
      <svelte:component this={collapsed ? PanelLeftOpen : PanelLeftClose} size={20}/>
    </button>
  </header>

  <nav>
    {#each navigation as item}
      <a href={item.href} class:active={isActive($page.url.pathname, item.href)} title={item.title}>
        <svelte:component this={icons[item.icon]} size={21}/>
        {#if !collapsed}<span>{item.title}</span>{/if}
      </a>
    {/each}
  </nav>

  <footer>
    {#each secondaryNavigation as item}
      <a href={item.href} class:active={isActive($page.url.pathname, item.href)} title={item.title}>
        <svelte:component this={icons[item.icon]} size={21}/>
        {#if !collapsed}<span>{item.title}</span>{/if}
      </a>
    {/each}

    <div class="profile" title={user.name}>
      <div class="avatar">{user.initials}</div>

      {#if !collapsed}
        <div class="identity">
          <strong>{user.name}</strong>
          <small>{user.role}</small>
        </div>
      {/if}
    </div>

    <button class="logout" title="Sign out" aria-label="Sign out" on:click={() => dispatch('logout')}>
      <LogOut size={19}/>
      {#if !collapsed}<span>Sign out</span>{/if}
    </button>
  </footer>
</aside>

<style>
  aside { width: 240px; flex-shrink: 0; height: 100%; display: flex; flex-direction: column; background: #111820; border-right: 1px solid #293442; color: #e2e8f0; transition: width .2s ease; overflow: hidden; }
  aside.collapsed { width: 68px; }

  header { display: flex; align-items: center; justify-content: space-between; padding: 22px 16px; min-height: 90px; }
  .brand { font-size: 30px; font-weight: 750; line-height: 1; letter-spacing: -1px; }
  .brand span { color: #67cbe9; }
  small { display: block; font-size: 12px; font-weight: 400; letter-spacing: .2px; color: #94a3b8; margin-top: 6px; }

  .toggle { background: transparent; color: #94a3b8; border: 0; cursor: pointer; padding: 7px; border-radius: 6px; }
  .toggle:hover { background: #233040; color: white; }

  nav { display: flex; flex-direction: column; gap: 5px; padding: 10px; }
  a, .logout { display: flex; align-items: center; gap: 13px; padding: 13px 14px; color: #cbd5e1; text-decoration: none; border-radius: 7px; font-size: 14px; white-space: nowrap; }
  a:hover, .logout:hover { background: #1d2936; color: white; }
  a.active { background: #19374b; color: #7dd3fc; font-weight: 600; }

  footer { margin-top: auto; padding: 10px; }
  .profile { display: flex; align-items: center; gap: 12px; padding: 18px 8px 8px; border-top: 1px solid #293442; margin-top: 10px; white-space: nowrap; }
  .avatar { width: 38px; height: 38px; flex-shrink: 0; display: grid; place-items: center; background: #256b91; border-radius: 50%; color: white; font-size: 14px; font-weight: 600; }
  .identity { min-width: 0; }
  .profile strong { display: block; font-size: 13px; overflow: hidden; text-overflow: ellipsis; }
  .profile small { margin-top: 4px; }
  .logout { width: 100%; background: transparent; border: none; cursor: pointer; text-align: left; margin-top: 6px; }

  .collapsed header { justify-content: center; padding-inline: 0; }
  .collapsed a, .collapsed .logout { justify-content: center; padding-inline: 0; }
  .collapsed .profile { justify-content: center; padding-inline: 0; }
</style>