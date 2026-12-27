
<script>
///home/bilal-tariq/00--TALEEM/taleem/src/routes/super/assets/svgs/+page.svelte
  import { config } from "$lib/config";
  import { send } from "$lib/send";

  const PAGE_SIZE = 50;
  const MAX_PAGE = 200;

  let items = $state([]);
  let page = $state(1);
  let totalPages = $state(1);
  let total = $state(0);
  let loading = $state(true);
  let error = $state("");

  let quickSlug = $state(null);
  let quickText = $state("");
  let quickMsg = $state("");
  let quickOk = $state(false);
  let quickSaving = $state(false);
  let deleting = $state(null);

  let query = $state("");
  let allItems = $state(null);
  let searching = $state(false);

  let isSearch = $derived(query.trim().length > 0);

  const tagText = svg => Array.isArray(svg.tags) ? svg.tags.join(" ") : (svg.tags ?? "");

  let results = $derived.by(() => {
    if (!isSearch || !allItems) return [];
    const words = query.toLowerCase().trim().split(/\s+/);
    return allItems.filter(svg => {
      const hay = `${svg.slug} ${svg.title ?? ""} ${tagText(svg)}`.toLowerCase();
      return words.every(w => hay.includes(w));
    });
  });

  let shown = $derived(isSearch ? results : items);

  async function ensureAll() {
    if (allItems || searching) return;
    searching = true;
    error = "";

    try {
      const all = [];
      let p = 1;
      let pages = 1;

      do {
        const data = await send("svg", "list", {
          page: p,
          pageSize: MAX_PAGE,
          full: true
        });
        all.push(...data.items);
        pages = data.pages;
        p += 1;
      } while (p <= pages);

      allItems = all;
    } catch (e) {
      error = e.message || "Unable to search SVGs.";
    } finally {
      searching = false;
    }
  }

  function onSearchInput() {
    quickSlug = null;
    if (query.trim()) ensureAll();
  }

  function clearSearch() {
    query = "";
    quickSlug = null;
    error = "";
  }

  async function load() {
    loading = true;
    error = "";
    quickSlug = null;

    try {
      const data = await send("svg", "list", {
        page,
        pageSize: PAGE_SIZE,
        full: true
      });

      items = data.items;
      page = data.page;
      totalPages = data.pages;
      total = data.total;
    } catch (e) {
      error = e.message || "Unable to load SVGs.";
    } finally {
      loading = false;
    }
  }

  function editUrl(slug) {
    // Temporary: the dedicated editor will move to /super later.
    return `${config.basePath}/super/edit/svg?slug=${encodeURIComponent(slug)}`;
  }

  function viewUrl(slug) {
    return `${config.basePath}/content/images/${encodeURIComponent(slug)}`;
  }

  async function deleteSvg(svg) {
    const slug = svg.slug;

    if (!confirm(`Permanently delete this SVG?\n\n${slug}\n\nThis may affect lessons using it. This action cannot be undone.`)) return;

    deleting = slug;
    error = "";

    try {
      const result = await send("svg", "delete", { slug });
      if (result?.ok === false) throw new Error(result.error || "Deletion was not confirmed.");

      allItems = null;
      await load();

      if (query.trim()) await ensureAll();
    } catch (e) {
      error = e.message || "Unable to delete SVG.";
    } finally {
      deleting = null;
    }
  }

  function toggleQuick(slug) {
    if (quickSlug === slug) {
      quickSlug = null;
      return;
    }

    quickSlug = slug;
    quickText = "";
    quickMsg = "";
    quickOk = false;
  }

  async function saveQuick(svg) {
    const body = quickText.trim();

    if (!body.includes("<svg") || !body.endsWith("</svg>")) {
      quickOk = false;
      quickMsg = "Not a complete <svg>…</svg>";
      return;
    }

    if (svg.body?.trim() && !confirm(`Replace existing SVG in ${svg.slug}? This changes the asset everywhere it is used.`)) return;

    quickSaving = true;
    quickMsg = "";
    quickOk = false;

    try {
      const result = await send("svg", "update", {
        slug: svg.slug,
        changes: { body }
      });

      if (result?.ok === false) throw new Error(result.error || "Update was not confirmed.");

      svg.body = body;

      const a = items.find(x => x.slug === svg.slug);
      if (a) a.body = body;

      const b = allItems?.find(x => x.slug === svg.slug);
      if (b) b.body = body;

      quickText = "";
      quickOk = true;
      quickMsg = "Saved successfully.";
    } catch (e) {
      quickOk = false;
      quickMsg = e.message || "Unable to save SVG.";
    } finally {
      quickSaving = false;
    }
  }

  function prevPage() {
    if (page > 1) {
      page -= 1;
      load();
    }
  }

  function nextPage() {
    if (page < totalPages) {
      page += 1;
      load();
    }
  }

  $effect(() => {
    load();
  });
</script>

<svelte:head>
  <title>SVG Library | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  <header class="header">
    <div>
      <div class="eyebrow">GLOBAL ASSET MANAGEMENT</div>
      <h1>SVG Library</h1>
      <p>Inspect, edit and manage shared SVG assets.</p>
    </div>

    <div class="header-count">
       <a class="create" href={`${config.basePath}/super/create/svg`}>
    + Upload SVG
  </a>
  
      {#if isSearch}
        {searching ? "Searching..." : `${results.length} found`}
      {:else}
        {total} SVGs
      {/if}

   

    </div>
  </header>

  <section class="search-panel">
    <input
      type="search"
      placeholder="Search slug, title or tags..."
      bind:value={query}
      oninput={onSearchInput}
      onkeydown={e => e.key === "Escape" && clearSearch()}
    />
    {#if isSearch}
      <button class="secondary" onclick={clearSearch}>Clear</button>
    {/if}
  </section>

  {#if error}
    <div class="notice error">{error}</div>
  {/if}

  {#if loading && !isSearch}
    <div class="state">Loading SVGs...</div>
  {:else if isSearch && searching}
    <div class="state">Loading SVG library for search...</div>
  {:else if shown.length === 0}
    <div class="state">No SVGs found.</div>
  {:else}
    <div class="grid">
      {#each shown as svg (svg.slug)}
        <article class="card">
          <div class="preview">
            <a href={viewUrl(svg.slug)} target="_blank" rel="noopener noreferrer" title="Open full size">
              {#key svg.body}
                <object
                  type="image/svg+xml"
                  data={`data:image/svg+xml;utf8,${encodeURIComponent(svg.body ?? "")}`}
                  aria-label={svg.title || svg.slug}
                ></object>
              {/key}
            </a>
          </div>

          <div class="info">
            <strong>{svg.slug}</strong>
            {#if svg.title}
              <span>{svg.title}</span>
            {/if}
            {#if tagText(svg)}
              <small>{tagText(svg)}</small>
            {/if}
          </div>

          <div class="actions">
            <a class="edit" href={editUrl(svg.slug)}>Edit</a>
            <button class="quick-button" onclick={() => toggleQuick(svg.slug)}>
              {quickSlug === svg.slug ? "Close" : "Quick Edit"}
            </button>
            <button
              class="danger"
              disabled={deleting !== null}
              onclick={() => deleteSvg(svg)}
            >
              {deleting === svg.slug ? "Deleting..." : "Delete"}
            </button>
          </div>

          {#if quickSlug === svg.slug}
            <form class="quick" onsubmit={e => { e.preventDefault(); saveQuick(svg); }}>
              <label>Replace SVG source</label>
              <textarea
                bind:value={quickText}
                rows="6"
                placeholder="Paste complete <svg>...</svg> here"
                spellcheck="false"
              ></textarea>

              <button class="save" type="submit" disabled={quickSaving || !quickText.trim()}>
                {quickSaving ? "Saving..." : "Save SVG"}
              </button>

              {#if quickMsg}
                <small class:ok={quickOk} class:bad={!quickOk}>{quickMsg}</small>
              {/if}
            </form>
          {/if}
        </article>
      {/each}
    </div>

    {#if !isSearch && totalPages > 1}
      <nav class="pagination">
        <button class="secondary" onclick={prevPage} disabled={page <= 1}>← Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button class="secondary" onclick={nextPage} disabled={page >= totalPages}>Next →</button>
      </nav>
    {/if}
  {/if}
</div>

<style>
  .page{min-height:100%;max-width:1400px;margin:auto;padding:30px;color:#eee5e6}
  .header{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:24px}
  .eyebrow{font-size:10px;font-weight:800;letter-spacing:1.5px;color:#d17b84}
  h1{margin:7px 0;color:#f1dadd;font-size:27px}
  .header p{margin:0;color:#a7979a;font-size:13px}
  .header-count{color:#d17b84;font-size:12px}
  .search-panel{display:flex;gap:9px;margin-bottom:20px;padding:14px;border:1px solid #403638;border-radius:9px;background:#292426}
  input,textarea{box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid #493b3e;border-radius:7px;background:#211d1e;color:#eee5e6;font:inherit;font-size:13px}
  input:focus,textarea:focus{outline:none;border-color:#a85d66}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:17px;align-items:start}
  .card{overflow:hidden;border:1px solid #403638;border-radius:9px;background:#292426}
  .preview{aspect-ratio:16/10;background:#171416}
  .preview a{display:block;width:100%;height:100%}
  .preview object{display:block;width:100%;height:100%;pointer-events:none}
  .info{display:grid;gap:6px;padding:13px;min-width:0}
  .info strong{overflow-wrap:anywhere;color:#eee5e6;font-size:13px}
  .info span{color:#c8b9bc;font-size:12px}
  .info small{color:#a7979a;font-size:11px;overflow-wrap:anywhere}
  .actions{display:flex;flex-wrap:wrap;gap:7px;padding:0 13px 13px}
  button,.edit{padding:8px 11px;border:1px solid #493b3e;border-radius:6px;background:#352c2e;color:#e8dadd;font-size:11px;text-decoration:none;cursor:pointer}
  button:disabled{opacity:.4;cursor:not-allowed}
  .edit{flex:1;text-align:center}
  .quick-button{background:#302b36;border-color:#55465f;color:#d4c4e6}
  .danger{border-color:#75434a;background:#382326;color:#e5a0a5}
  .danger:hover:not(:disabled){background:#512b30}
  .quick{display:grid;gap:9px;padding:0 13px 13px}
  .quick label{color:#d17b84;font-size:11px;font-weight:700}
  textarea{resize:vertical;font:11px/1.5 ui-monospace,monospace}
  .save{justify-self:start;border-color:#75434a;background:#512b30;color:#f4dfe1}
  .ok{color:#a8d5b7}
  .bad{color:#e5a0a5}
  .pagination{display:flex;align-items:center;justify-content:center;gap:16px;margin:28px 0}
  .pagination span{color:#c8b9bc;font-size:12px}
  .secondary{background:transparent;color:#c8b9bc}
  .state{padding:45px;text-align:center;color:#a7979a}
  .notice{margin:15px 0;padding:12px;border:1px solid #75434a;border-radius:7px;color:#e5a0a5;font-size:13px}
  @media(max-width:650px){.page{padding:16px}.header{align-items:flex-start}}

  .header-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.create{padding:8px 14px;border:1px solid #75434a;border-radius:6px;background:#512b30;color:#f4dfe1;font-size:12px;text-decoration:none;white-space:nowrap}
.create:hover{background:#65363c}
</style>
