
<script>
// src/routes/super/edit/move/+page.svelte
import { page } from "$app/state";
import { goto } from "$app/navigation";
import { send } from "$lib/send";
import { config } from "$lib/config.js";

let slug = $state("");
let role = $state("");
let originalCourse = $state("");
let originalGroup = $state("");
let item = $state(null);
let courses = $state([]);
let groups = $state([]);
let selectedCourse = $state("");
let selectedGroup = $state("");
let loading = $state(true);
let groupsLoading = $state(false);
let saving = $state(false);
let error = $state("");

const noChange = $derived(
	selectedCourse === originalCourse &&
	selectedGroup === originalGroup
);

const canSubmit = $derived(
	!!selectedCourse &&
	!!selectedGroup &&
	!noChange &&
	!saving &&
	!groupsLoading
);

async function loadGroups(courseSlug) {
	groupsLoading = true;
	try {
		groups = await send("group", "list", { courseSlug });
	} catch (e) {
		error = e.message;
		groups = [];
	} finally {
		groupsLoading = false;
	}
}

async function init() {
	slug = page.url.searchParams.get("slug") || "";
	role = page.url.searchParams.get("role") || "";
	originalCourse = page.url.searchParams.get("course") || "";
	originalGroup = page.url.searchParams.get("group") || "";

	if (!slug || !originalCourse || !originalGroup) {
		error = "Missing slug, course or group in URL.";
		loading = false;
		return;
	}

	selectedCourse = originalCourse;
	selectedGroup = originalGroup;

	try {
		const [itemData, courseList] = await Promise.all([
			send("library", "get", { slug }),
			send("course", "list", {})
		]);

		item = itemData;
		courses = courseList;
		await loadGroups(originalCourse);
	} catch (e) {
		error = e.message;
	} finally {
		loading = false;
	}
}

async function onCourseChange(event) {
	selectedCourse = event.currentTarget.value;
	selectedGroup = "";
	await loadGroups(selectedCourse);
}

function onGroupChange(event) {
	selectedGroup = event.currentTarget.value;
}

async function submitMove() {
	if (!canSubmit) return;

	const courseTitle =
		courses.find(c => c.slug === selectedCourse)?.title || selectedCourse;

	const groupTitle =
		groups.find(g => g.slug === selectedGroup)?.title || selectedGroup;

	if (!confirm(`Move "${item?.title || slug}" to ${courseTitle} / ${groupTitle}?`)) return;

	saving = true;
	error = "";

	try {
		await send("library", "update", {
			slug,
			changes: {
				courseSlug: selectedCourse,
				groupSlug: selectedGroup
			}
		});

		goto(
			`${config.basePath}/super/edit/content` +
			`?course=${encodeURIComponent(selectedCourse)}` +
			`&group=${encodeURIComponent(selectedGroup)}` +
			`&slug=${encodeURIComponent(slug)}` +
			`&role=${encodeURIComponent(role)}`
		);
	} catch (e) {
		error = e.message;
	} finally {
		saving = false;
	}
}

init();
</script>

<div class="page">
	<header class="page-heading">
		<div class="eyebrow">LIBRARY MANAGEMENT</div>
		<h1>Move Content</h1>
		<p>Move this item to a different course or group.</p>
	</header>

	{#if loading}
		<p class="muted">Loading...</p>
	{:else if error && !item}
		<p class="error">{error}</p>
	{:else}
		<div class="item-summary">
			<strong>{item?.title || slug}</strong>
			<span>{slug} · {role}</span>
			<span class="current">
				Currently in: {originalCourse} / {originalGroup}
			</span>
		</div>

		{#if error}
			<p class="error">{error}</p>
		{/if}

		<label>
			Course
			<select value={selectedCourse} onchange={onCourseChange} disabled={saving}>
				<option value="" disabled>Select a course</option>
				{#each courses as c}
					<option value={c.slug}>{c.title}</option>
				{/each}
			</select>
		</label>

		<label>
			Group
			<select
				value={selectedGroup}
				onchange={onGroupChange}
				disabled={saving || groupsLoading || !selectedCourse}
			>
				<option value="" disabled>
					{groupsLoading ? "Loading groups..." : "Select a group"}
				</option>
				{#each groups as g}
					<option value={g.slug}>{g.title}</option>
				{/each}
			</select>
		</label>

		<button class="submit" onclick={submitMove} disabled={!canSubmit}>
			{saving ? "Moving..." : "Move"}
		</button>
	{/if}
</div>

<style>
.page{width:min(100% - 48px,620px);margin:36px auto 64px;color:var(--theme-text,aliceblue);font-family:inherit}
.page-heading{margin-bottom:24px}
.eyebrow{font-size:.68rem;font-weight:700;letter-spacing:.14em;color:var(--theme-accent,#bd7782);margin-bottom:7px}
h1{font-size:1.65rem;margin:0 0 6px;font-family:Georgia,serif}
.page-heading p,.muted{color:var(--theme-muted,#a99da0);margin:0;font-size:.92rem}
.item-summary{display:grid;gap:5px;margin-bottom:24px;padding:16px;border:1px solid var(--theme-border,#49383c);border-radius:8px;background:var(--theme-panel,#282326)}
.item-summary span{color:var(--theme-muted,#b4a8aa);font-size:.88rem}
.current{margin-top:5px}
label{display:grid;gap:7px;margin-bottom:18px;font-size:.9rem;color:var(--theme-text,aliceblue)}
select{width:100%;box-sizing:border-box;padding:11px 12px;background:var(--theme-panel,#282326);color:var(--theme-text,aliceblue);border:1px solid var(--theme-border,#49383c);border-radius:7px;font:inherit}
select:focus{outline:1px solid var(--theme-accent,#bd7782);border-color:var(--theme-accent,#bd7782)}
select:disabled{opacity:.5;cursor:default}
.submit{width:100%;padding:11px 14px;margin-top:8px;border:1px solid var(--theme-accent,#8d4b56);border-radius:7px;background:var(--theme-accent,#713b45);color:#fff;font:inherit;font-weight:600;cursor:pointer}
.submit:hover:not(:disabled){filter:brightness(1.12)}
.submit:disabled{opacity:.5;cursor:default}
.error{color:#ff8585}
</style>
