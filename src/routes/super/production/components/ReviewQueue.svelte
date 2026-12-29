<script>
	import { ReviewKind } from "../js/productionViews.js";

	let {
		rows = [], courses = [], teachers = [],
		onReview = () => {}
	} = $props();

	let courseFilter = $state("");
	let teacherFilter = $state("");
	let kindFilter = $state("");
	let search = $state("");

	let filtered = $derived(rows.filter(row => {
		const text = `${row.title} ${row.deckSlug} ${row.version?.slug ?? ""}`.toLowerCase();

		return (!courseFilter || row.courseSlug === courseFilter) &&
			(!teacherFilter || String(row.teacherId) === String(teacherFilter)) &&
			(!kindFilter || row.kind === kindFilter) &&
			text.includes(search.trim().toLowerCase());
	}));
</script>

<section class="queue">
	<header>
		<h2>Review queue</h2>
		<small>{filtered.length} pending decisions</small>
	</header>

	<div class="filters">
		<select bind:value={courseFilter} aria-label="Filter by Course">
			<option value="">All courses</option>
			{#each courses as course}
				<option value={course.slug}>{course.title}</option>
			{/each}
		</select>

		<select bind:value={teacherFilter} aria-label="Filter by Teacher">
			<option value="">All teachers</option>
			{#each teachers as teacher}
				<option value={teacher.id}>{teacher.email}</option>
			{/each}
		</select>

		<select bind:value={kindFilter} aria-label="Review type">
			<option value="">All review types</option>
			<option value={ReviewKind.DECK}>Deck submissions</option>
			<option value={ReviewKind.VERSION}>Audio versions</option>
			<option value={ReviewKind.PUBLICATION}>Publication</option>
		</select>

		<input type="search" placeholder="Search Deck or Version..." bind:value={search}/>
	</div>

	<div class="table-wrap">
		<table>
			<thead>
				<tr>
					<th>Deck</th>
					<th>Course / Group</th>
					<th>Teacher</th>
					<th>Pending decision</th>
					<th>Action</th>
				</tr>
			</thead>

			<tbody>
				{#each filtered as row (row.key)}
					<tr>
						<td>
							<strong>{row.title}</strong>
							{#if row.version}<small>{row.version.slug}</small>{/if}
						</td>
						<td>
							{row.courseTitle}
							<small>{row.groupTitle}</small>
						</td>
						<td>{row.teacherName}</td>
						<td>{row.decision}</td>
						<td><button onclick={() => onReview(row)}>{row.action}</button></td>
					</tr>
				{:else}
					<tr><td colspan="5" class="empty">No pending decisions found.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<style>
	.queue { margin-top:24px; }
	header { display:flex; align-items:center; gap:15px; margin-bottom:15px; }
	h2 { margin:0; font-size:23px; color:var(--text); }
	small { display:block; font-size:11px; color:var(--muted); margin-top:3px; }
	.filters { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:15px; }

	select,input,button {
		width:auto; margin:0; padding:9px 12px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px; font-size:13px;
	}
	input { flex:1; min-width:180px; }
	button { background:var(--accent); cursor:pointer; white-space:nowrap; }
	button:hover { filter:brightness(1.2); }

	.table-wrap { overflow-x:auto; border:1px solid var(--border); border-radius:8px; }
	table { width:100%; margin:0; border-collapse:collapse; }
	th,td {
		padding:12px; text-align:left; color:var(--text);
		border-bottom:1px solid var(--border); background:transparent; font-size:13px;
	}
	th { background:var(--surface); }
	strong { font-weight:500; }
	tr:last-child td { border-bottom:0; }
	.empty { text-align:center; padding:30px; color:var(--muted); }
</style>