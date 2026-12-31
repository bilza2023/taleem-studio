<script>
  import { LayoutDashboard } from 'lucide-svelte';
</script>

<svelte:head>
  <title>Overview | Taleem Workspace</title>
</svelte:head>

<section>
  <div class="heading">
    <LayoutDashboard size={26}/>
    <h1>Overview</h1>
  </div>

  <div class="placeholder">
    <LayoutDashboard size={42} strokeWidth={1}/>
    <h2>Welcome to Taleem Workspace</h2>
    <p>Your course overview will appear here.</p>
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 24px; height: 100%; }
  .heading { display: flex; align-items: center; gap: 12px; }
  h1 { font-size: 26px; font-weight: 650; margin: 0; }
  .placeholder { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1px dashed #344152; border-radius: 10px; color: #94a3b8; }
  h2 { font-size: 20px; color: #e2e8f0; margin: 18px 0 6px; }
  p { font-size: 14px; margin: 0; }
</style>