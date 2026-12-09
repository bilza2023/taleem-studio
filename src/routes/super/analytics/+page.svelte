
<script>
  import { onMount } from "svelte";
  import { send } from "$lib/send";
  import { config } from "$lib/config.js";

  let report = $state(null);
  let loading = $state(true);
  let error = $state("");
  let expanded = $state({});
  let days = $state(30);
  let sortBy = $state("most");

  const PERIODS = [
    { value: 7, label: "Last 7 days" },
    { value: 30, label: "Last 30 days" },
    { value: 90, label: "Last 90 days" },
    { value: 0, label: "All time" }
  ];

  const SORTS = [
    { value: "most", label: "Most opens" },
    { value: "least", label: "Least opens" },
    { value: "students", label: "Most students" },
    { value: "name", label: "Name" }
  ];

  async function load() {
    loading = true;
    error = "";
    try {
      report = await send("analytics", "summary", { days });
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  onMount(load);

  function toggle(slug) {
    expanded[slug] = !expanded[slug];
  }

  let sorted = $derived.by(() => {
    const list = [...(report?.courses ?? [])];
    switch (sortBy) {
      case "least":
        return list.sort((a, b) => a.opens.total - b.opens.total);
      case "students":
        return list.sort((a, b) => b.uniqueStudents - a.uniqueStudents);
      case "name":
        return list.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return list.sort((a, b) => b.opens.total - a.opens.total);
    }
  });

  function playerHref(slug) {
    return `${config.basePath}/admin/player?lesson=${encodeURIComponent(slug)}`;
  }
</script>

<svelte:head>
  <title>Analytics | Taleem Super Admin</title>
</svelte:head>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">PLATFORM INSIGHTS</div>
      <h1>Analytics</h1>
      <p>Course engagement and student activity across Taleem.</p>
    </div>

    <div class="tools">
      <select bind:value={days} onchange={load} aria-label="Period">
        {#each PERIODS as p}
          <option value={p.value}>{p.label}</option>
        {/each}
      </select>

      <select bind:value={sortBy} aria-label="Sort courses">
        {#each SORTS as s}
          <option value={s.value}>{s.label}</option>
        {/each}
      </select>

      <button class="refresh" onclick={load} disabled={loading}>
        {loading ? "Loading..." : "↻ Refresh"}
      </button>
    </div>
  </header>

  {#if loading && !report}
    <div class="state">Loading analytics...</div>
  {:else if error}
    <div class="error">{error}</div>
    <button class="refresh" onclick={load}>Try Again</button>
  {:else if report}
    <section class="stats">
      <div class="stat">
        <span>Lesson Opens</span>
        <strong>{report.totals.opens.total}</strong>
      </div>
      <div class="stat">
        <span>Unique Students</span>
        <strong class="good">{report.totals.uniqueStudents}</strong>
      </div>
      <div class="stat">
        <span>Student Opens</span>
        <strong>{report.totals.opens.student}</strong>
      </div>
      <div class="stat">
        <span>Anonymous Opens</span>
        <strong class="warn">{report.totals.opens.anonymous}</strong>
      </div>
      <div class="stat">
        <span>Admin Opens</span>
        <strong class="muted">{report.totals.opens.admin}</strong>
      </div>
    </section>

    <section class="table-panel">
      <div class="table-heading">
        <div>
          <h2>Course Performance</h2>
          <p>{sorted.length} courses · Expand a course to inspect individual lessons.</p>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th></th>
              <th>Course</th>
              <th class="num">Opens</th>
              <th class="num">Students</th>
              <th class="num">Student Opens</th>
              <th class="num">Anonymous</th>
              <th class="num">Admin</th>
              <th class="num">Lessons Opened</th>
            </tr>
          </thead>

          <tbody>
            {#each sorted as r (r.courseSlug)}
              <tr class:open={expanded[r.courseSlug]}>
                <td>
                  {#if r.lessons.length}
                    <button
                      class="expand"
                      onclick={() => toggle(r.courseSlug)}
                      aria-label="Show lessons"
                      aria-expanded={!!expanded[r.courseSlug]}
                    >{expanded[r.courseSlug] ? "▾" : "▸"}</button>
                  {/if}
                </td>
                <td class="course">{r.title}</td>
                <td class="num" class:muted={!r.opens.total}>{r.opens.total}</td>
                <td class="num good">{r.uniqueStudents}</td>
                <td class="num">{r.opens.student}</td>
                <td class="num">{r.opens.anonymous}</td>
                <td class="num muted">{r.opens.admin}</td>
                <td class="num">{r.lessons.length}</td>
              </tr>

              {#if expanded[r.courseSlug]}
                <tr class="detail">
                  <td></td>
                  <td colspan="7">
                    <table>
                      <thead>
                        <tr>
                          <th>Lesson</th>
                          <th class="num">Opens</th>
                          <th class="num">Students</th>
                          <th class="num">Anonymous</th>
                          <th class="num">Admin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {#each r.lessons as l (l.slug)}
                          <tr>
                            <td class="course">
                              <a href={playerHref(l.slug)}>{l.title}</a>
                            </td>
                            <td class="num">{l.opens.total}</td>
                            <td class="num good">{l.uniqueStudents}</td>
                            <td class="num">{l.opens.anonymous}</td>
                            <td class="num muted">{l.opens.admin}</td>
                          </tr>
                        {/each}
                      </tbody>
                    </table>
                  </td>
                </tr>
              {/if}
            {/each}
          </tbody>

          <tfoot>
            <tr class="total-row">
              <td></td>
              <td>Total · {sorted.length} courses</td>
              <td class="num">{report.totals.opens.total}</td>
              <td class="num good">{report.totals.uniqueStudents}</td>
              <td class="num">{report.totals.opens.student}</td>
              <td class="num">{report.totals.opens.anonymous}</td>
              <td class="num muted">{report.totals.opens.admin}</td>
              <td class="num"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  {/if}
</div>

<style>
  .page { min-height:100%; padding:28px; box-sizing:border-box; background:#211d1e; color:#eee5e6; }
  .page-header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:18px; margin-bottom:24px; }
  .eyebrow { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1.5px; }
  h1 { margin:7px 0; color:#f1dadd; font-size:26px; }
  h2 { margin:0 0 6px; color:#f1dadd; font-size:17px; }
  .page-header p,.table-heading p { margin:0; color:#a7979a; font-size:12px; }
  .tools { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
  select { width:auto; max-width:100%; padding:9px 30px 9px 11px; border:1px solid #493b3e; border-radius:7px; background:#292426; color:#eee5e6; font-size:12px; }
  button { cursor:pointer; }
  .refresh { padding:9px 14px; border:1px solid #75434a; border-radius:7px; background:#512b30; color:#f4dfe1; font-size:12px; }
  .refresh:hover { background:#693840; }
  button:disabled { opacity:.5; cursor:default; }
  .stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin-bottom:22px; }
  .stat { display:flex; flex-direction:column; gap:9px; padding:16px; border:1px solid #403638; border-radius:9px; background:#292426; }
  .stat span { color:#a7979a; font-size:10px; font-weight:700; letter-spacing:.6px; text-transform:uppercase; }
  .stat strong { color:#f1dadd; font-size:25px; line-height:1.1; }
  .good { color:#80bd96!important; }
  .warn { color:#e0b96e!important; }
  .muted { color:#a7979a!important; opacity:.65; }
  .table-panel { padding:20px; border:1px solid #403638; border-radius:10px; background:#292426; }
  .table-heading { margin-bottom:17px; }
  .table-wrap { overflow-x:auto; border:1px solid #403638; border-radius:8px; background:#211d1e; }
  table { width:100%; margin:0; border-collapse:collapse; font-size:12px; }
  th,td { padding:12px 13px; border-bottom:1px solid #403638; background:transparent; color:#eee5e6; white-space:nowrap; }
  th { background:#292426; color:#a7979a; font-size:10px; font-weight:700; letter-spacing:.5px; text-align:left; text-transform:uppercase; }
  .num { text-align:right; font-variant-numeric:tabular-nums; }
  tr.open>td { background:#33282a; }
  .course { font-weight:600; }
  .course a { color:#d98b94; font-weight:600; text-decoration:none; }
  .course a:hover { text-decoration:underline; }
  .expand { all:unset; padding:0 5px; color:#d17b84; cursor:pointer; font-size:16px; }
  .detail>td { padding:12px; background:#262123; white-space:normal; }
  .detail table { border:1px solid #403638; border-radius:7px; overflow:hidden; font-size:11px; }
  .detail th,.detail td { padding:9px 11px; }
  .detail tbody tr:last-child td { border-bottom:0; }
  .total-row td { border-top:2px solid #594247; border-bottom:0; background:#33282a; font-weight:800; }
  .state { padding:45px; color:#d17b84; text-align:center; }
  .error { margin-bottom:15px; padding:14px; border:1px solid #75434a; border-radius:7px; background:#382529; color:#e5a0a5; }
  @media(max-width:768px) {
    .page { padding:16px; }
    .page-header { align-items:flex-start; flex-direction:column; }
    .tools { width:100%; }
    .tools select { flex:1; }
    .table-panel { padding:12px; }
  }
</style>
