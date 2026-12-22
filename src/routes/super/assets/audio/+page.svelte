
<script>
  import { onMount } from "svelte";
  import { config } from "$lib/config";
  import { send } from "$lib/send";

  const PAGE_SIZE = 30;
  let assets = $state([]);
  let search = $state("");
  let page = $state(1);
  let loading = $state(true);
  let error = $state("");
  let deleting = $state(null);

  const tagText = asset => Array.isArray(asset.tags) ? asset.tags.join(" ") : asset.tags || "";

  let filtered = $derived.by(() => {
    const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return assets.filter(asset => {
      if (asset.type !== "AUDIO") return false;
      const hay = `${asset.slug} ${asset.title || ""} ${tagText(asset)}`.toLowerCase();
      return words.every(w => hay.includes(w));
    }).sort((a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0));
  });

  let totalPages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  let current = $derived(Math.min(page, totalPages));
  let shown = $derived(filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE));

  onMount(async () => {
    try {
      const list = (await send("assets", "list", {})) ?? [];
      assets = list.map(a => ({ ...a, type: String(a.type).toUpperCase() }));
    } catch (e) {
      error = e.message || "Unable to load audio.";
    } finally {
      loading = false;
    }
  });

  function resetPage() { page = 1; }

  function goTo(n) {
    page = Math.min(Math.max(1, n), totalPages);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function previewUrl(asset) {
    return `${config.basePath}/content/audio/${asset.slug}`;
  }

  function editUrl(asset) {
    return `${config.basePath}/admin/edit/audio?slug=${encodeURIComponent(asset.slug)}`;
  }

  async function deleteAsset(asset) {
    if (!confirm(`Permanently delete this audio asset?\n\n${asset.slug}\n\nThis may affect lessons using it. This action cannot be undone.`)) return;

    deleting = asset.slug;
    error = "";

    try {
      const result = await send("audio", "delete", { slug: asset.slug });
      if (result?.ok === false) throw new Error(result.error || "Deletion was not confirmed.");
      assets = assets.filter(a => !(a.slug === asset.slug && a.type === "AUDIO"));
    } catch (e) {
      error = e.message || "Unable to delete audio.";
    } finally {
      deleting = null;
    }
  }

  function downloadManifest() {
    const manifest = filtered.map(asset => ({
      type: asset.type,
      slug: asset.slug,
      title: asset.title || "",
      description: asset.description || "",
      tags: asset.tags || []
    }));

    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audio-manifest.json";
    a.click();
    URL.revokeObjectURL(url);
  }
</script>

<svelte:head>
  <title>Audio | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  <header class="header">
    <div>
      <div class="eyebrow">GLOBAL RESOURCE MANAGEMENT</div>
      <h1>Audio</h1>
      <p>Browse, inspect and manage Taleem's shared audio files.</p>
     
    </div>

    <div class="header-actions">
      <span class="total">{filtered.length} audio files</span>
      <button class="download" onclick={downloadManifest} disabled={!filtered.length}>
        ↓ Download Manifest ({filtered.length})
      </button>
       <a class="create" href={`${config.basePath}/super/create/audio`}>
      + Upload Audio
    </a>
    </div>
  </header>

  <section class="toolbar">
    <input
      type="search"
      bind:value={search}
      oninput={resetPage}
      onkeydown={e => e.key === "Escape" && (search = "", resetPage())}
      placeholder="Search slug, title or tags..."
    />
  </section>

  {#if error}
    <div class="notice error">{error}</div>
  {/if}

  {#if loading}
    <div class="state">Loading audio...</div>
  {:else if !filtered.length}
    <div class="state">No audio files found.</div>
  {:else}
    <div class="count">
      {filtered.length} matching audio files · Page {current} of {totalPages}
    </div>

    <div class="grid">
      {#each shown as asset (asset.slug)}
        <article class="card">
          <div class="preview">
            <div class="audio-preview">
              <span class="music">♫</span>
              <span class="audio-label">AUDIO</span>
              <audio controls preload="none" src={previewUrl(asset)}></audio>
            </div>
          </div>

          <div class="info">
            <strong>{asset.slug}</strong>
            {#if asset.title}<span>{asset.title}</span>{/if}
            <span class="type">AUDIO</span>
            {#if tagText(asset)}<small>{tagText(asset)}</small>{/if}
          </div>
<br/>
          <div class="actions">
            <!-- <a class="edit" href={editUrl(asset)}>Edit</a> -->
            <button
              class="danger"
              disabled={deleting !== null}
              onclick={() => deleteAsset(asset)}
            >
              {deleting === asset.slug ? "Deleting..." : "Delete"}
            </button>
          </div>
        </article>
      {/each}
    </div>

    {#if totalPages > 1}
      <nav class="pagination">
        <button onclick={() => goTo(current - 1)} disabled={current <= 1}>
          ← Previous
        </button>
        <span>Page {current} of {totalPages}</span>
        <button onclick={() => goTo(current + 1)} disabled={current >= totalPages}>
          Next →
        </button>
      </nav>
    {/if}
  {/if}
</div>

<style>
  .page{min-height:100%;padding:30px;max-width:1400px;margin:auto;color:#eee5e6}
  .header{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:24px}
  .eyebrow{font-size:10px;font-weight:800;letter-spacing:1.5px;color:#d17b84}
  h1{margin:7px 0;color:#f1dadd;font-size:27px}
  .header p{margin:0;color:#a7979a;font-size:13px}
  .header-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
  .total,.count{color:#c8b9bc;font-size:12px}
  .toolbar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;padding:15px;border:1px solid #403638;border-radius:10px;background:#292426}
  input{flex:1;min-width:220px;padding:10px 12px;border:1px solid #493b3e;border-radius:7px;background:#211d1e;color:#eee5e6;font:inherit;font-size:13px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
  .card{overflow:hidden;border:1px solid #403638;border-radius:9px;background:#292426}
  .preview{height:160px;display:flex;align-items:center;justify-content:center;padding:15px;background:#f5f3f3;color:#111}
  .audio-preview{display:flex;width:100%;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#555}
  .music{font-size:42px;line-height:1}
  .audio-label{font-size:12px}
  .audio-preview audio{width:100%;max-width:240px;height:34px}
  .info{display:grid;gap:6px;padding:13px;min-width:0}
  .info strong{overflow-wrap:anywhere;color:#eee5e6;font-size:13px}
  .info span{color:#c8b9bc;font-size:12px}
  .info small{color:#a7979a;font-size:11px;overflow-wrap:anywhere}
  .info .type{color:#d17b84;font-size:10px;font-weight:800;letter-spacing:1px}
  .actions{display:flex;gap:8px;padding:0 13px 13px}
  button,.edit{padding:8px 12px;border:1px solid #493b3e;border-radius:6px;background:#352c2e;color:#e8dadd;font-size:12px;text-decoration:none;cursor:pointer}
  button:disabled{opacity:.4;cursor:not-allowed}
  .edit{flex:1;text-align:center}
  .danger{border-color:#75434a;background:#382326;color:#e5a0a5}
  .danger:hover:not(:disabled){background:#512b30}
  .download{border-color:#75434a;background:#512b30;color:#f4dfe1}
  .pagination{display:flex;justify-content:center;align-items:center;gap:16px;margin:28px 0}
  .pagination span{color:#c8b9bc;font-size:12px}
  .state{padding:45px;text-align:center;color:#a7979a}
  .notice{margin:15px 0;padding:12px;border:1px solid #75434a;border-radius:7px;color:#e5a0a5;font-size:13px}
  @media(max-width:650px){.page{padding:16px}.header{align-items:flex-start}}

  .create{padding:8px 14px;border:1px solid #75434a;border-radius:6px;background:#512b30;color:#f4dfe1;font-size:12px;text-decoration:none;white-space:nowrap}
.create:hover{background:#65363c}
</style>
