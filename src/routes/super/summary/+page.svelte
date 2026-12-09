
<script>
	import { onMount } from "svelte";
	import { send } from "$lib/send";
	import { config } from "$lib/config.js";

	let rows = $state([]);
	let loading = $state(true);
	let error = $state("");
	let expanded = $state({});
	let sortBy = $state("least");

	const SORTS = [
		{ value: "least", label: "Least complete" },
		{ value: "most", label: "Most complete" },
		{ value: "unanswered", label: "Unanswered" },
		{ value: "name", label: "Name" }
	];

	function pct(pub, draft) {
		const d = pub + draft;
		return d ? Math.round((pub / d) * 100) : 0;
	}

	function tier(p, live) {
		if (!live) return "none";
		if (p === 100) return "done";
		if (p >= 67) return "high";
		if (p >= 34) return "mid";
		return "low";
	}

	function summarize(course, groups, items, unanswered) {
		const s = {
			total: 0, PUBLISHED: 0, DRAFT: 0, ARCHIVED: 0, noThumb: 0,
			decks: { pub: 0, total: 0 },
			articles: { pub: 0, total: 0 }
		};

		const byGroup = new Map(groups.map(g => [
			g.slug,
			{ slug: g.slug, title: g.title ?? g.slug, PUBLISHED: 0, DRAFT: 0, ARCHIVED: 0 }
		]));

		let orphans = 0;

		for (const item of items) {
			s.total++;
			s[item.status] = (s[item.status] ?? 0) + 1;
			if (!item.thumbnail) s.noThumb++;

			const bucket = item.type === "PLAYER" ? s.decks : item.type === "ARTICLE" ? s.articles : null;
			if (bucket && item.status !== "ARCHIVED") {
				bucket.total++;
				if (item.status === "PUBLISHED") bucket.pub++;
			}

			const g = byGroup.get(item.groupSlug);
			if (g) g[item.status] = (g[item.status] ?? 0) + 1;
			else orphans++;
		}

		const groupRows = [...byGroup.values()].map(g => {
			const live = g.PUBLISHED + g.DRAFT;
			return { ...g, live, percent: pct(g.PUBLISHED, g.DRAFT) };
		});

		const live = s.PUBLISHED + s.DRAFT;

		return {
			slug: course.slug,
			title: course.title ?? course.slug,
			...s,
			live,
			percent: pct(s.PUBLISHED, s.DRAFT),
			groups: groupRows,
			groupCount: groupRows.length,
			emptyGroups: groupRows.filter(g => g.live === 0).length,
			orphans,
			unanswered
		};
	}

	async function loadCourse(course) {
		try {
			const [groups, items, open] = await Promise.all([
				send("group", "list", { courseSlug: course.slug }),
				send("library", "list", { courseSlug: course.slug }),
				send("inquiry", "list", { courseSlug: course.slug, status: "OPEN", pageSize: 1 }).catch(() => null)
			]);

			return summarize(course, groups ?? [], items ?? [], open ? open.total : null);
		} catch (err) {
			return { slug: course.slug, title: course.title ?? course.slug, error: err.message };
		}
	}

	async function load() {
		loading = true;
		error = "";
		try {
			const courses = await send("course", "list", {});
			rows = await Promise.all((courses ?? []).map(loadCourse));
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

	let okRows = $derived(rows.filter(r => !r.error));

	let totals = $derived.by(() => {
		const t = {
			courses: rows.length, live: 0, pub: 0, draft: 0, archived: 0,
			decks: { pub: 0, total: 0 },
			articles: { pub: 0, total: 0 },
			emptyGroups: 0, groupCount: 0, noThumb: 0, unanswered: 0
		};

		for (const r of okRows) {
			t.live += r.live;
			t.pub += r.PUBLISHED;
			t.draft += r.DRAFT;
			t.archived += r.ARCHIVED;
			t.decks.pub += r.decks.pub;
			t.decks.total += r.decks.total;
			t.articles.pub += r.articles.pub;
			t.articles.total += r.articles.total;
			t.emptyGroups += r.emptyGroups;
			t.groupCount += r.groupCount;
			t.noThumb += r.noThumb;
			t.unanswered += r.unanswered ?? 0;
		}

		t.percent = pct(t.pub, t.draft);
		return t;
	});

	let sorted = $derived.by(() => {
		const list = [...rows];
		const p = r => r.error ? -1 : r.percent;

		switch (sortBy) {
			case "most": return list.sort((a, b) => p(b) - p(a));
			case "unanswered": return list.sort((a, b) => (b.unanswered ?? -1) - (a.unanswered ?? -1));
			case "name": return list.sort((a, b) => a.title.localeCompare(b.title));
			default: return list.sort((a, b) => p(a) - p(b));
		}
	});

	function courseHref(slug, group) {
		let href = `${config.basePath}/admin/course?course=${encodeURIComponent(slug)}`;
		if (group) href += `&group=${encodeURIComponent(group)}`;
		return href;
	}
</script>

<div class="summary">
	<header class="head">
		<div>
			<h1>Content summary</h1>
			<p class="subtitle">Platform-wide content status across all courses</p>
		</div>
		<div class="tools">
			<select bind:value={sortBy} aria-label="Sort courses">
				{#each SORTS as s}
					<option value={s.value}>{s.label}</option>
				{/each}
			</select>
			<button class="btn" onclick={load} disabled={loading}>
				{loading ? "Loading…" : "↻ Refresh"}
			</button>
		</div>
	</header>

	{#if loading && !rows.length}
		<p class="muted">Loading summary…</p>
	{:else if error}
		<p class="err">{error}</p>
	{:else}
		<section class="stats">
			<div class="stat"><span class="label">Courses</span><strong>{totals.courses}</strong></div>
			<div class="stat"><span class="label">Live items</span><strong>{totals.live}</strong></div>
			<div class="stat"><span class="label">Published</span><strong class="good">{totals.pub}</strong></div>
			<div class="stat"><span class="label">Drafts</span><strong class="warn">{totals.draft}</strong></div>
			<div class="stat wide">
				<span class="label">Overall complete</span>
				<div class="bar-line">
					<div class="bar"><div class={`fill ${tier(totals.percent, totals.live)}`} style:width={`${totals.percent}%`}></div></div>
					<strong>{totals.percent}%</strong>
				</div>
			</div>
			<div class="stat"><span class="label">Unanswered</span><strong class:alert={totals.unanswered > 0}>{totals.unanswered}</strong></div>
		</section>

		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th></th><th>Course</th><th class="col-bar">Complete</th>
						<th class="num">Published</th><th class="num">Draft</th><th class="num">Archived</th>
						<th class="num">Decks</th><th class="num">Articles</th><th class="num">Empty groups</th>
						<th class="num">No thumb</th><th class="num">Unanswered</th>
					</tr>
				</thead>
				<tbody>
					{#each sorted as r (r.slug)}
						{#if r.error}
							<tr><td></td><td>{r.title}</td><td colspan="9" class="err">{r.error}</td></tr>
						{:else}
							<tr class:open={expanded[r.slug]}>
								<td><button class="expand" onclick={() => toggle(r.slug)} aria-label="Show groups" aria-expanded={!!expanded[r.slug]}>{expanded[r.slug] ? "▾" : "▸"}</button></td>
								<td class="course">
									<a href={courseHref(r.slug)}>{r.title}</a>
									{#if r.orphans}<span class="flag" title="Items whose group doesn't exist">⚠ {r.orphans} ungrouped</span>{/if}
								</td>
								<td class="col-bar">
									<div class="bar-line">
										<div class="bar"><div class={`fill ${tier(r.percent, r.live)}`} style:width={`${r.percent}%`}></div></div>
										<span class="pct">{r.live ? `${r.percent}%` : "–"}</span>
									</div>
								</td>
								<td class="num good">{r.PUBLISHED}</td>
								<td class="num" class:warn={r.DRAFT > 0}>{r.DRAFT}</td>
								<td class="num muted">{r.ARCHIVED}</td>
								<td class="num">{r.decks.pub}/{r.decks.total}</td>
								<td class="num">{r.articles.pub}/{r.articles.total}</td>
								<td class="num" class:warn={r.emptyGroups > 0}>{r.emptyGroups}/{r.groupCount}</td>
								<td class="num" class:warn={r.noThumb > 0}>{r.noThumb}</td>
								<td class="num" class:alert={r.unanswered > 0}>{r.unanswered ?? "–"}</td>
							</tr>
							{#if expanded[r.slug]}
								<tr class="detail">
									<td></td>
									<td colspan="10">
										<div class="groups">
											{#each r.groups as g (g.slug)}
												<a class="group" class:empty={g.live === 0} href={courseHref(r.slug, g.slug)}>
													<span class="g-name">{g.title}</span>
													<div class="bar small"><div class={`fill ${tier(g.percent, g.live)}`} style:width={`${g.percent}%`}></div></div>
													<span class="g-counts">
														{#if g.live === 0}empty{:else}
															<span class="good">{g.PUBLISHED}</span> / {g.live}
															{#if g.ARCHIVED}<span class="muted"> · {g.ARCHIVED} arch</span>{/if}
														{/if}
													</span>
												</a>
											{/each}
										</div>
									</td>
								</tr>
							{/if}
						{/if}
					{/each}
				</tbody>
				<tfoot>
					<tr class="total-row">
						<td></td><td>Total · {totals.courses} courses</td>
						<td class="col-bar">
							<div class="bar-line">
								<div class="bar"><div class={`fill ${tier(totals.percent, totals.live)}`} style:width={`${totals.percent}%`}></div></div>
								<span class="pct">{totals.live ? `${totals.percent}%` : "–"}</span>
							</div>
						</td>
						<td class="num good">{totals.pub}</td>
						<td class="num" class:warn={totals.draft > 0}>{totals.draft}</td>
						<td class="num muted">{totals.archived}</td>
						<td class="num">{totals.decks.pub}/{totals.decks.total}</td>
						<td class="num">{totals.articles.pub}/{totals.articles.total}</td>
						<td class="num" class:warn={totals.emptyGroups > 0}>{totals.emptyGroups}/{totals.groupCount}</td>
						<td class="num" class:warn={totals.noThumb > 0}>{totals.noThumb}</td>
						<td class="num" class:alert={totals.unanswered > 0}>{totals.unanswered}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	{/if}
</div>

<style>
	.summary{min-height:100%;padding:1.25rem 1.5rem 3rem;background:#211d1e;color:#eee5e6;box-sizing:border-box}
	.head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem}
	.head h1{margin:0;font-size:1.5rem;font-weight:700;color:#f5e9ea}
	.subtitle{margin:.35rem 0 0;color:#a99799;font-size:.85rem}
	.tools{display:flex;gap:.5rem;align-items:center}
	.tools select,.btn{width:auto;margin:0;padding:.5rem .8rem;border:1px solid #514044;border-radius:7px;background:#302729;color:#f1e6e7;font-size:.9rem}
	.tools select{padding-right:2rem}
	.btn{cursor:pointer;background:#743b45;border-color:#96515d;font-weight:600}
	.btn:hover:not(:disabled){background:#884854}
	.btn:disabled{opacity:.5;cursor:wait}
	.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.75rem;margin-bottom:1.25rem}
	.stat{display:flex;flex-direction:column;gap:.4rem;padding:.9rem 1rem;border:1px solid #49383c;border-radius:10px;background:#2a2325}
	.stat.wide{grid-column:span 2}
	.stat strong{font-size:1.5rem;line-height:1.1;color:#f4e8e9}
	.label{font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#b49fa2}
	.bar-line{display:flex;align-items:center;gap:.6rem}
	.bar{flex:1;height:10px;min-width:80px;overflow:hidden;border-radius:999px;background:#493b3e}
	.bar.small{height:6px;min-width:0}
	.fill{height:100%;border-radius:999px;transition:width .3s ease}
	.fill.low{background:#d65b61}.fill.mid{background:#c99a4c}.fill.high{background:#639d73}.fill.done{background:#48a36a}.fill.none{background:transparent}
	.pct{min-width:3ch;font-size:.85rem;font-variant-numeric:tabular-nums;color:#d8c8ca}
	.table-wrap{overflow-x:auto;border:1px solid #49383c;border-radius:10px;background:#292224}
	table{width:100%;margin:0;border-collapse:collapse;font-size:.9rem}
	th,td{padding:.65rem .7rem;border-bottom:1px solid #403336;background:transparent;color:#e9dddf;white-space:nowrap}
	th{font-size:.7rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;text-align:left;color:#bca9ac;background:#302729}
	.num{text-align:right;font-variant-numeric:tabular-nums}
	.col-bar{min-width:180px}
	tr.open>td{background:#33292c}
	.course a{color:#e39aa4;font-weight:650;text-decoration:none}
	.course a:hover{text-decoration:underline;color:#ffc0c7}
	.flag{margin-left:.5rem;font-size:.75rem;color:#d7aa61}
	.expand{all:unset;cursor:pointer;padding:0 .3rem;font-size:.9rem;color:#d8b9bd}
	.expand:hover{color:#fff}
	.detail td{white-space:normal;background:#302729}
	.groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.5rem;padding:.35rem 0 .55rem}
	.group{display:flex;flex-direction:column;gap:.35rem;padding:.6rem .7rem;border:1px solid #514044;border-radius:8px;background:#292224;color:#eee5e6;text-decoration:none;font-size:.85rem}
	.group:hover{border-color:#a85c68;background:#35292c}
	.group.empty{border-style:dashed;border-color:#a64d57;opacity:.85}
	.g-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
	.g-counts{font-size:.75rem;color:#c6b4b7}
	.good{color:#79bd8b!important}.warn{color:#e0b35e!important}.alert{color:#e8757b!important;font-weight:700}.muted{color:#9d8b8e!important}.err{color:#ed777d!important}
	.total-row td{font-weight:700;font-size:.95rem;border-top:2px solid #594349;border-bottom:none;background:#352a2d}
	.total-row .bar{height:12px}
	@media(max-width:768px){.summary{padding:1rem}.stat.wide{grid-column:span 1}}
</style>
