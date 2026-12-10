
<script>
  import { onMount } from "svelte";
  import { config } from "$lib/config";
  import { send } from "$lib/send";

  const PAGE_SIZE = 30;
  let assets = $state([]);
  let search = $state("");
  let type = $state("ALL");
  let page = $state(1);
  let loading = $state(true);
  let error = $state("");
  let deleting = $state(null);

  const tagText = asset => Array.isArray(asset.tags) ? asset.tags.join(" ") : asset.tags || "";

  let filtered = $derived.by(() => {
    const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return assets.filter(asset => {
      if (type !== "ALL" && asset.type !== type) return false;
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
      error = e.message || "Unable to load assets.";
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
    return `${config.basePath}/content/images/${asset.slug}`;
  }

  function editUrl(asset) {
    const kind = { IMAGE: "image", SVG: "svg", AUDIO: "audio" }[asset.type];
    return kind ? `${config.basePath}/admin/edit/${kind}?slug=${encodeURIComponent(asset.slug)}` : "#";
  }

  async function deleteAsset(asset) {
    const kind = { IMAGE: "image", SVG: "svg", AUDIO: "audio" }[asset.type];
    if (!kind) {
      error = `Unknown asset type: ${asset.type}`;
      return;
    }

    if (!confirm(`Permanently delete this ${asset.type.toLowerCase()} asset?\n\n${asset.slug}\n\nThis may affect lessons using it. This action cannot be undone.`)) return;

    deleting = `${asset.type}:${asset.slug}`;
    error = "";

    try {
      const result = await send(kind, "delete", { slug: asset.slug });
      if (result?.ok === false) throw new Error(result.error || "Deletion was not confirmed.");
      assets = assets.filter(a => !(a.slug === asset.slug && a.type === asset.type));
    } catch (e) {
      error = e.message || "Unable to delete asset.";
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
    a.download = "asset-manifest.json";
    a.click();
    URL.revokeObjectURL(url);
  }
</script>

<svelte:head>
  <title>Assets | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  <header class="header">
    <div>
      <div class="eyebrow">GLOBAL RESOURCE MANAGEMENT</div>
      <h1>Assets</h1>
      <p>Browse, inspect and manage Taleem's shared assets.</p>
    </div>
    <div class="header-actions">
      <span class="total">{assets.length} assets</span>
      <button class="download" onclick={downloadManifest} disabled={!filtered.length}>↓ Download Manifest ({filtered.length})</button>
    </div>
  </header>

  <section class="toolbar">
    <input type="search" bind:value={search} oninput={resetPage} onkeydown={e => e.key === "Escape" && (search = "", resetPage())} placeholder="Search slug, title or tags..." />
    <select bind:value={type} onchange={resetPage}>
      <option value="ALL">All asset types</option>
      <option value="IMAGE">Images</option>
      <option value="SVG">SVG</option>
      <option value="AUDIO">Audio</option>
    </select>
  </section>

  {#if error}
    <div class="notice error">{error}</div>
  {/if}

  {#if loading}
    <div class="state">Loading assets...</div>
  {:else if !filtered.length}
    <div class="state">No assets found.</div>
  {:else}
    <div class="count">{filtered.length} matching assets · Page {current} of {totalPages}</div>

    <div class="grid">
      {#each shown as asset (`${asset.type}:${asset.slug}`)}
        <article class="card">
          <div class="preview">
            {#if asset.type === "SVG" || asset.type === "IMAGE"}
              <a href={previewUrl(asset)} target="_blank" rel="noopener noreferrer">
                <img src={previewUrl(asset)} alt={asset.title || asset.slug} loading="lazy" />
              </a>
            {:else if asset.type === "AUDIO"}
              <div class="audio-preview">♫<span>AUDIO</span></div>
            {:else}
              <div class="placeholder">ASSET</div>
            {/if}
          </div>

          <div class="info">
            <strong>{asset.slug}</strong>
            {#if asset.title}<span>{asset.title}</span>{/if}
            <span class="type">{asset.type}</span>
            {#if tagText(asset)}<small>{tagText(asset)}</small>{/if}
          </div>

          <div class="actions">
            <a class="edit" href={editUrl(asset)}>Edit</a>
            <button class="danger" disabled={deleting !== null} onclick={() => deleteAsset(asset)}>
              {deleting === `${asset.type}:${asset.slug}` ? "Deleting..." : "Delete"}
            </button>
          </div>
        </article>
      {/each}
    </div>

    {#if totalPages > 1}
      <nav class="pagination">
        <button onclick={() => goTo(current - 1)} disabled={current <= 1}>← Previous</button>
        <span>Page {current} of {totalPages}</span>
        <button onclick={() => goTo(current + 1)} disabled={current >= totalPages}>Next →</button>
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
  input,select{padding:10px 12px;border:1px solid #493b3e;border-radius:7px;background:#211d1e;color:#eee5e6;font:inherit;font-size:13px}
  input{flex:1;min-width:220px}
  select{min-width:160px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
  .card{overflow:hidden;border:1px solid #403638;border-radius:9px;background:#292426}
  .preview{height:160px;display:flex;align-items:center;justify-content:center;padding:15px;background:#f5f3f3;color:#111}
  .preview a{display:flex;width:100%;height:100%;align-items:center;justify-content:center}
  .preview img{max-width:100%;max-height:140px;object-fit:contain}
  .audio-preview{display:flex;flex-direction:column;align-items:center;font-size:42px;color:#555}
  .audio-preview span{font-size:12px}
  .placeholder{color:#777}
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
</style>
