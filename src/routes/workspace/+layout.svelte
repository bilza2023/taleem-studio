<script>
  import { setContext } from 'svelte';
  import { writable } from 'svelte/store';
  import { page } from '$app/stores';
  import { afterNavigate, goto } from '$app/navigation';
  import { send } from '$lib/send';
  import Sidebar from './components/Sidebar.svelte';
  import Topbar from './components/Topbar.svelte';
  import workspace from './workspace.json';

  let collapsed = false, loading = true, error = '';

  const account = writable(null);
  const courses = writable([]);
  const selectedCourse = writable('');

  async function refreshCourses(preferredSlug) {
    const items = await send('teacher.workspace', 'getCourses');
    courses.set(items);

    selectedCourse.update(current => {
      const slug = preferredSlug ?? current;
      return items.some(c => c.slug === slug) ? slug : items[0]?.slug ?? '';
    });
  }

  setContext('workspace', { account, courses, selectedCourse, refreshCourses });

  async function signOut() {
    localStorage.removeItem('taleem-admin-token');
    localStorage.removeItem('taleem-admin-email');
    account.set(null);
    courses.set([]);
    selectedCourse.set('');
    await goto('/workspace/signin', { replaceState: true });
  }

  async function loadWorkspace() {
    loading = true;
    error = '';

    try {
      if (!localStorage.getItem('taleem-admin-token')) {
        await signOut();
        return;
      }

      account.set(await send('teacher.account', 'getProfile'));
      await refreshCourses();
    } catch (err) {
      if (err.status === 401 || err.status === 403) await signOut();
      else error = err.message;
    } finally {
      loading = false;
    }
  }

  afterNavigate(({ to }) => {
    if (to?.url.pathname === '/workspace/signin') {
      account.set(null);
      courses.set([]);
      selectedCourse.set('');
      return;
    }

    if (!$account) loadWorkspace();
  });

  $: user = $account ? {
    id: $account.id,
    name: $account.email,
    initials: $account.email.slice(0, 2).toUpperCase(),
    role: $account.accountType === 'SUPER' ? 'Super' : 'Teacher'
  } : null;
</script>

{#if $page.url.pathname === '/workspace/signin'}
  <slot/>
{:else if error}
  <div class="loading">
    <p>{error}</p>
    <button on:click={loadWorkspace}>Retry</button>
  </div>
{:else if loading || !user}
  <div class="loading">Loading workspace...</div>
{:else}
  <div class="workspace">
    <Sidebar
      bind:collapsed
      {user}
      navigation={workspace.navigation}
      secondaryNavigation={workspace.secondaryNavigation}
      on:logout={signOut}
    />

    <div class="workspace-body">
      <Topbar
        bind:selectedCourse={$selectedCourse}
        courses={$courses}
        navigation={[...workspace.navigation, ...workspace.secondaryNavigation]}
      />

      <main>
        <slot/>
      </main>
    </div>
  </div>
{/if}

<style>
  .workspace { display: flex; width: 100%; height: 100dvh; overflow: hidden; background: #0d131b; color: #f1f5f9; font-family: Inter, system-ui, sans-serif; }
  .workspace-body { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
  main { flex: 1; min-height: 0; overflow: auto; padding: 24px; }
  .loading { height: 100dvh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #0d131b; color: #e2e8f0; }
</style>