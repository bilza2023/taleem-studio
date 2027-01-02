<script>
  import { page } from '$app/stores';
  import { Search, ChevronRight, ChevronDown } from 'lucide-svelte';

  export let courses = [];
  export let selectedCourse = '';
  export let navigation = [];

  $: currentPage = [...navigation].reverse().find(item =>
    $page.url.pathname === item.href ||
    (item.href !== '/workspace' && $page.url.pathname.startsWith(item.href + '/'))
  )?.title || 'Overview';
</script>

<header>
  <div class="breadcrumb">
    <span>Workspace</span>
    <ChevronRight size={16}/>
    <strong>{currentPage}</strong>
  </div>

  <div class="actions">
    <div class="course-selector">
      <select bind:value={selectedCourse} aria-label="Select course" disabled={!courses.length}>
        {#if !courses.length}
          <option value="">No courses available</option>
        {:else}
          {#each courses as course}
            <option value={course.slug}>
              {course.title}{course.isActive === false ? ' (Inactive)' : ''}
            </option>
          {/each}
        {/if}
      </select>
      <ChevronDown size={16}/>
    </div>

    <button class="search" title="Search" aria-label="Search" disabled>
      <Search size={20}/>
    </button>
  </div>
</header>

<style>
  header { height: 64px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 24px; background: #111820; border-bottom: 1px solid #293442; }
  .breadcrumb { display: flex; align-items: center; gap: 10px; font-size: 14px; color: #94a3b8; }
  .breadcrumb strong { color: #f1f5f9; font-weight: 600; }
  .actions { display: flex; align-items: center; gap: 12px; }

  .course-selector { position: relative; display: flex; align-items: center; }
  select { appearance: none; min-width: 230px; padding: 10px 38px 10px 14px; background: #151e28; color: #e2e8f0; border: 1px solid #344152; border-radius: 7px; font: inherit; font-size: 14px; cursor: pointer; }
  select:disabled { opacity: .65; cursor: default; }
  .course-selector :global(svg) { position: absolute; right: 12px; color: #94a3b8; pointer-events: none; }

  .search { display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid #344152; border-radius: 7px; background: transparent; color: #cbd5e1; }
  .search:disabled { opacity: .6; cursor: default; }
  select:focus-visible, button:focus-visible { outline: 2px solid #67cbe9; outline-offset: 2px; }
</style>