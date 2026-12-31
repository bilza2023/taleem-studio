<script>
  import Sidebar from './components/Sidebar.svelte';
  import Topbar from './components/Topbar.svelte';
  import workspace from './workspace.json';

  let collapsed = false;
  let selectedCourse = workspace.selectedCourse;
</script>

<div class="workspace">
  <Sidebar
    bind:collapsed
    user={workspace.user}
    navigation={workspace.navigation}
    secondaryNavigation={workspace.secondaryNavigation}
  />

  <div class="workspace-body">
    <Topbar
      bind:selectedCourse
      courses={workspace.courses}
      navigation={[...workspace.navigation, ...workspace.secondaryNavigation]}
    />

    <main>
      <slot/>
    </main>
  </div>
</div>

<style>
  .workspace { display: flex; width: 100%; height: 100dvh; overflow: hidden; background: #0d131b; color: #f1f5f9; font-family: Inter, system-ui, sans-serif; }
  .workspace-body { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
  main { flex: 1; min-height: 0; overflow: auto; padding: 24px; }
</style>