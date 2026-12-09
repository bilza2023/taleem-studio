
<script>
  import { onMount } from "svelte";
  import { send } from "$lib/send";

  const DURATIONS = [
    { key: "1", label: "1 month", months: 1 },
    { key: "3", label: "3 months", months: 3 },
    { key: "6", label: "6 months", months: 6, price: 5000 },
    { key: "12", label: "1 year", months: 12, price: 8000 },
    { key: "lifetime", label: "Lifetime", lifetime: true }
  ];

  let courses = $state([]);
  let gEmail = $state("");
  let gCourse = $state("");
  let gDuration = $state("12");
  let gAmount = $state("8000");
  let granting = $state(false);
  let grantMsg = $state("");
  let grantErr = $state("");

  let fEmail = $state("");
  let fCourse = $state("");
  let fActive = $state("");
  let rows = $state([]);
  let loading = $state(true);
  let error = $state("");
  let busyId = $state(null);

  const courseTitle = (slug) => courses.find(c => c.slug === slug)?.title ?? slug;
  const when = (d) => d ? new Date(d).toLocaleDateString() : "";

  function statusOf(s) {
    const now = new Date();
    if (s.cancelledAt) return "cancelled";
    if (new Date(s.startsAt) > now) return "upcoming";
    if (s.endsAt && new Date(s.endsAt) < now) return "expired";
    return "active";
  }

  onMount(async () => {
    try {
      courses = await send("course", "list", {});
    } catch (err) {
      error = err.message;
    }
    load();
  });

  async function load() {
    loading = true;
    error = "";
    try {
      rows = await send("subscription", "list", {
        userEmail: fEmail.trim() || undefined,
        courseSlug: fCourse || undefined,
        active: fActive === "" ? undefined : fActive === "true"
      });
    } catch (err) {
      error = err.message;
      rows = [];
    } finally {
      loading = false;
    }
  }

  function onDuration() {
    const d = DURATIONS.find(x => x.key === gDuration);
    if (d?.price) gAmount = String(d.price);
  }

  async function grant(e) {
    e.preventDefault();
    grantMsg = "";
    grantErr = "";

    const d = DURATIONS.find(x => x.key === gDuration);
    const input = {
      userEmail: gEmail.trim(),
      courseSlug: gCourse,
      ...(d.lifetime ? { lifetime: true } : { months: d.months })
    };

    if (String(gAmount).trim() !== "") input.amount = Number(gAmount);

    granting = true;
    try {
      const s = await send("subscription", "grant", input);
      grantMsg = `Granted ${courseTitle(s.courseSlug)} to ${input.userEmail}: ${when(s.startsAt)} → ${s.endsAt ? when(s.endsAt) : "lifetime"}.`;
      fEmail = input.userEmail;
      await load();
    } catch (err) {
      grantErr = err.message;
    } finally {
      granting = false;
    }
  }

  async function revoke(s) {
    if (!confirm(`Cancel ${s.user?.email ?? "this student"}'s ${courseTitle(s.courseSlug)} subscription?`)) return;

    busyId = s.id;
    try {
      await send("subscription", "revoke", { id: s.id });
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      busyId = null;
    }
  }

  function searchSubmit(e) {
    e.preventDefault();
    load();
  }

  function clearFilters() {
    fEmail = "";
    fCourse = "";
    fActive = "";
    load();
  }
</script>

<svelte:head>
  <title>Subscriptions | Super Admin</title>
</svelte:head>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">PLATFORM OPERATIONS</div>
      <h1>Subscriptions</h1>
      <p>Grant, manage and monitor student course subscriptions.</p>
    </div>
    <div class="header-count">{rows.length} records shown</div>
  </header>

  <form class="card grant" onsubmit={grant}>
    <div class="section-heading">
      <div>
        <h2>Grant a Subscription</h2>
        <p>Give a student access to a course.</p>
      </div>
    </div>

    <div class="grid">
      <label>
        Student Email
        <input type="email" required bind:value={gEmail} placeholder="student@example.com" />
      </label>

      <label>
        Course
        <select required bind:value={gCourse}>
          <option value="" disabled>— Pick a course —</option>
          {#each courses as c (c.slug)}
            <option value={c.slug}>{c.title ?? c.slug}</option>
          {/each}
        </select>
      </label>

      <label>
        Duration
        <select bind:value={gDuration} onchange={onDuration}>
          {#each DURATIONS as d (d.key)}
            <option value={d.key}>{d.label}</option>
          {/each}
        </select>
      </label>

      <label>
        Amount (Rs)
        <input type="number" min="0" step="1" bind:value={gAmount} placeholder="Optional" />
      </label>
    </div>

    <p class="hint">If the student already has an active period for this course, the new one starts when it ends.</p>

    {#if grantErr}
      <div class="message error">{grantErr}</div>
    {/if}
    {#if grantMsg}
      <div class="message success">{grantMsg}</div>
    {/if}

    <div class="form-actions">
      <button class="primary" type="submit" disabled={granting}>
        {granting ? "Granting..." : "Grant Subscription"}
      </button>
    </div>
  </form>

  <section class="records">
    <div class="section-heading">
      <div>
        <h2>Subscription Records</h2>
        <p>Search and manage existing student subscriptions.</p>
      </div>
      <button class="secondary refresh" type="button" onclick={load} disabled={loading}>
        ↻ Refresh
      </button>
    </div>

    <form class="filters" onsubmit={searchSubmit}>
      <input type="email" bind:value={fEmail} placeholder="Exact student email" />

      <select bind:value={fCourse} onchange={load}>
        <option value="">All Courses</option>
        {#each courses as c (c.slug)}
          <option value={c.slug}>{c.title ?? c.slug}</option>
        {/each}
      </select>

      <select bind:value={fActive} onchange={load}>
        <option value="">Any Status</option>
        <option value="true">Active</option>
        <option value="false">Not Active</option>
      </select>

      <button class="primary" type="submit">Search</button>
      <button class="secondary" type="button" onclick={clearFilters}>Clear</button>
    </form>

    {#if loading}
      <div class="empty">Loading subscriptions...</div>
    {:else if error}
      <div class="message error">{error}</div>
    {:else if rows.length === 0}
      <div class="empty">No subscriptions found.</div>
    {:else}
      <div class="result-count">{rows.length} subscription{rows.length === 1 ? "" : "s"}</div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Course</th>
              <th>Starts</th>
              <th>Ends</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as s (s.id)}
              {@const st = statusOf(s)}
              <tr>
                <td>
                  <button class="link" type="button" title="Use in grant form" onclick={() => gEmail = s.user?.email ?? ""}>
                    {s.user?.email ?? s.userId}
                  </button>
                  {#if s.user?.name}
                    <div class="muted">{s.user.name}</div>
                  {/if}
                </td>
                <td>{courseTitle(s.courseSlug)}</td>
                <td>{when(s.startsAt)}</td>
                <td>{s.endsAt ? when(s.endsAt) : "Lifetime"}</td>
                <td>{s.amount ?? "—"}</td>
                <td>
                  <span class="badge {st}">{st}</span>
                  {#if s.cancelledAt}
                    <div class="muted">{when(s.cancelledAt)}</div>
                  {/if}
                </td>
                <td class="right">
                  {#if !s.cancelledAt}
                    <button class="revoke" disabled={busyId === s.id} onclick={() => revoke(s)}>
                      {busyId === s.id ? "..." : "Revoke"}
                    </button>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
</div>

<style>
  .page { min-height:100%; padding:28px; box-sizing:border-box; background:#211d1e; color:#eee5e6; }
  .page-header { max-width:1250px; margin:0 auto 25px; display:flex; justify-content:space-between; align-items:center; gap:15px; }
  .eyebrow { color:#d17b84; font-size:10px; font-weight:800; letter-spacing:1.5px; }
  h1 { margin:7px 0; color:#f1dadd; font-size:26px; }
  h2 { margin:0 0 5px; color:#f1dadd; font-size:17px; }
  .page-header p,.section-heading p { margin:0; color:#a7979a; font-size:13px; }
  .header-count,.result-count { color:#a7979a; font-size:12px; }
  .card,.records { max-width:1250px; margin:0 auto 22px; padding:22px; border:1px solid #403638; border-radius:10px; background:#292426; }
  .section-heading { display:flex; justify-content:space-between; align-items:center; gap:15px; margin-bottom:20px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:15px; }
  label { display:grid; gap:8px; color:#e8d5d8; font-size:12px; font-weight:700; }
  input,select { box-sizing:border-box; width:100%; min-width:0; padding:10px 12px; border:1px solid #493b3e; border-radius:7px; outline:none; background:#211d1e; color:#eee5e6; font:inherit; font-size:13px; }
  input:focus,select:focus { border-color:#b76570; }
  input::placeholder { color:#887b7e; }
  select option { background:#292426; color:#eee5e6; }
  .hint { margin:15px 0; color:#a7979a; font-size:12px; }
  .form-actions { display:flex; justify-content:flex-end; margin-top:18px; }
  button { width:auto; margin:0; padding:9px 15px; border:1px solid #75434a; border-radius:7px; background:#512b30; color:#f4dfe1; font:inherit; font-size:12px; cursor:pointer; }
  button:hover:not(:disabled) { background:#693840; }
  button:disabled { opacity:.5; cursor:default; }
  .primary { background:#512b30; }
  .secondary { border-color:#493b3e; background:transparent; color:#c8b9bc; }
  .secondary:hover:not(:disabled) { background:#393033; }
  .filters { display:flex; flex-wrap:wrap; gap:9px; margin-bottom:18px; }
  .filters input { flex:2 1 220px; width:auto; }
  .filters select { flex:1 1 150px; width:auto; }
  .filters button { flex-shrink:0; }
  .refresh { white-space:nowrap; }
  .message { margin:14px 0; padding:12px; border:1px solid; border-radius:7px; font-size:12px; }
  .error { border-color:#75434a; background:#382529; color:#e5a0a5; }
  .success { border-color:#426b56; background:#23382c; color:#a8d5b7; }
  .empty { padding:35px 15px; border:1px dashed #493b3e; border-radius:8px; color:#a7979a; text-align:center; font-size:13px; }
  .result-count { margin-bottom:10px; }
  .table-wrap { overflow-x:auto; border:1px solid #403638; border-radius:8px; background:#211d1e; }
  table { width:100%; border-collapse:collapse; font-size:12px; white-space:nowrap; }
  th,td { padding:13px 14px; text-align:left; border-bottom:1px solid #403638; vertical-align:middle; }
  th { background:#292426; color:#a7979a; font-size:10px; text-transform:uppercase; letter-spacing:.7px; }
  tbody tr:last-child td { border-bottom:0; }
  tbody tr:hover { background:#292426; }
  .muted { margin-top:5px; color:#a7979a; font-size:10px; }
  .link { padding:0; border:0; background:none; color:#e8c5ca; font-weight:600; text-align:left; }
  .link:hover { background:none; text-decoration:underline; }
  .right { text-align:right; }
  .revoke { padding:6px 11px; border-color:#75434a; background:transparent; color:#e5a0a5; }
  .revoke:hover:not(:disabled) { background:#512b30; }
  .badge { display:inline-block; padding:4px 8px; border-radius:20px; font-size:9px; font-weight:800; letter-spacing:.5px; text-transform:uppercase; }
  .badge.active { background:#23382c; color:#a8d5b7; }
  .badge.upcoming { background:#25364a; color:#a4c9f1; }
  .badge.expired { background:#39301f; color:#e4c477; }
  .badge.cancelled { background:#393033; color:#c8b9bc; }
  @media(max-width:700px) {
    .page { padding:16px; }
    .page-header { align-items:flex-start; flex-direction:column; }
    .card,.records { padding:16px; }
    .section-heading { align-items:flex-start; }
    .filters input,.filters select { flex:1 1 100%; }
  }
</style>
