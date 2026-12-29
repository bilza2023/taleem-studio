
<script>
// src/routes/super/course/+page.svelte
import { onMount } from "svelte";
import HomeLinks from "../components/HomeLinks.svelte";
import GroupSidebar from "../components/GroupSidebar.svelte";
import FilterBar from "../components/FilterBar.svelte";
import Footer from "$lib/components/Footer.svelte";
import { page } from "$app/state";
import { goto } from "$app/navigation";
import { send } from "$lib/send";
import tagsList from "$lib/utils/tags-list.json";
import { parseTags } from "$lib/utils/tags.js";
import { filterItems, countItems } from "$lib/utils/filterItems.js";

let course = $state(null);
let groupings = $state([]);
let items = $state([]);
let loaded = $state(false);
let error = $state("");

let sidebarOpen = $state(false);
let isMobile = $state(false);
let search = $state("");

// URL is the source of truth
let courseSlug = $derived(
	page.url.searchParams.get("course") ??
	page.url.searchParams.get("slug")
);
let statusFilter = $derived(page.url.searchParams.get("status") ?? "");

let tagFilter = $derived.by(() => {
	const t = page.url.searchParams.get("tag") ?? "";
	return Object.hasOwn(tagsList, t) ? t : "";
});

let selectedGroup = $derived.by(() => {
	const g = page.url.searchParams.get("group") ?? "";
	return groupings.some(x => x.slug === g) ? g : "";
});

// Group filtering
let groupItems = $derived(
	selectedGroup
		? items.filter(item => item.groupSlug === selectedGroup)
		: items
);

// Status and tag counts
let filterCounts = $derived(countItems(groupItems));

// Final filtered items
let visibleItems = $derived(
	filterItems(groupItems, {
		status: statusFilter,
		tag: tagFilter,
		search
	})
);

// Sidebar counts
let counts = $derived.by(() => {
	const c = {};
	for (const item of items) {
		c[item.groupSlug] = (c[item.groupSlug] ?? 0) + 1;
	}
	return c;
});

let selectedTitle = $derived(
	selectedGroup
		? (groupings.find(g => g.slug === selectedGroup)?.title ?? selectedGroup)
		: "All lessons"
);

// Load course, groups and library
async function loadLibrary(slug) {
	try {
		error = "";
		loaded = false;

		const [courseData, groups, res] = await Promise.all([
    send("super.syllabus", "getCourse", { courseId: slug }),
    send("super.syllabus", "getGroups", { courseId: slug }),
    send("super.syllabus", "getDecks", { courseSlug: slug })
]);

		if (!courseData) {
			error = `Course "${slug}" not found.`;
			return;
		}

		const list = Array.isArray(res) ? res : (res?.items ?? []);

		course = courseData;
		groupings = groups;

		items = list.map(item => ({
			...item,
			courseSlug: slug,
			image: item.thumbnail,
			tags: parseTags(item.tags)
		}));

		loaded = true;
	} catch (err) {
		error = err.message;
	}
}

// Reload only when course changes
$effect(() => {
	if (courseSlug) {
		loadLibrary(courseSlug);
	} else {
		error = "No course specified.";
	}
});

// Responsive sidebar
$effect(() => {
	const mq = window.matchMedia("(max-width: 768px)");

	// const apply = () => {
	// 	isMobile = mq.matches;
	// 	sidebarOpen = !mq.matches;
	// };

	const apply = () => {
    isMobile = mq.matches;
    sidebarOpen = mq.matches;
};
	apply();
	mq.addEventListener("change", apply);
	return () => mq.removeEventListener("change", apply);
});

function selectGroup(slug) {
	const url = new URL(page.url);

	if (slug) url.searchParams.set("group", slug);
	else url.searchParams.delete("group");

	goto(url, { replaceState: true, keepFocus: true });

	if (isMobile) sidebarOpen = false;
}

function setParam(name, value) {
	const url = new URL(page.url);

	if (value) url.searchParams.set(name, value);
	else url.searchParams.delete(name);

	goto(url, { replaceState: true, noScroll: true, keepFocus: true });
}

// Add content to current course and selected group
function addContent() {
	const params = new URLSearchParams({
		course: courseSlug
	});

	if (selectedGroup) {
		params.set("group", selectedGroup);
	}

	goto(`/super/create/content?${params.toString()}`);
}

// ---------- Pin current view ----------
const PIN_PREFIX = "taleem.super.pin.";

let pinKey = $derived(PIN_PREFIX + courseSlug);

function readPin(key) {
	try {
		return localStorage.getItem(key) || "";
	} catch {
		return "";
	}
}

let pinnedUrl = $state("");
let currentUrl = $derived(page.url.pathname + page.url.search);
let isPinned = $derived(pinnedUrl !== "" && pinnedUrl === currentUrl);

$effect(() => {
	pinnedUrl = readPin(pinKey);
});

function togglePin() {
	try {
		if (isPinned) {
			localStorage.removeItem(pinKey);
			pinnedUrl = "";
		} else {
			localStorage.setItem(pinKey, currentUrl);
			pinnedUrl = currentUrl;
		}
	} catch {
		// localStorage unavailable
	}
}

// Restore pinned view on arrival
onMount(() => {
	if (!courseSlug || page.url.searchParams.get("group")) return;

	const saved = readPin(pinKey);
	if (saved) goto(saved, { replaceState: true });
});
</script>

<svelte:head>
	<title>{course?.title || "Course"} | Super Admin</title>
</svelte:head>

{#if error}
	<p class="message">{error}</p>
{:else if !loaded}
	<p class="message">Loading course...</p>
{:else}
	<div class="course-page">

		<header class="topbar">
			<button
				class="bar-btn menu-btn"
				onclick={() => sidebarOpen = !sidebarOpen}
				aria-label="Toggle groups"
				aria-expanded={sidebarOpen}
			>☰</button>

			<h1 class="course-title">{course.title ?? courseSlug}</h1>
		</header>

		<div class="layout">
			{#if sidebarOpen}
				{#if isMobile}
					<div
						class="backdrop"
						role="presentation"
						onclick={() => sidebarOpen = false}
					></div>
				{/if}

				<aside class="sidebar" class:drawer={isMobile}>
					<GroupSidebar
						groups={groupings}
						{counts}
						total={items.length}
						value={selectedGroup}
						onSelect={selectGroup}
					/>
				</aside>
			{/if}

			<main class="body">
				<div class="workspace-heading">
					<h2 class="group-heading">
						{selectedTitle}
						<span>· {visibleItems.length} lessons</span>

						{#if selectedGroup}
							<button
								class="pin"
								class:active={isPinned}
								onclick={togglePin}
								title={isPinned ? "Unpin this view" : "Pin this view"}
								aria-pressed={isPinned}
							>📌</button>
						{/if}
					</h2>

					<button class="add-content" onclick={addContent}>
						<span>＋</span> Add Content
					</button>
				</div>

				<FilterBar
					{search}
					status={statusFilter}
					tag={tagFilter}
					counts={filterCounts}
					shown={visibleItems.length}
					{tagsList}
					onSearch={(v) => search = v}
					onStatus={(v) => setParam("status", v)}
					onTag={(v) => setParam("tag", v)}
				/>

				<HomeLinks homeLinks={visibleItems} />
			</main>
		</div>
	</div>

	<Footer />
{/if}

<style>

.course-page {
  --topbar-h: 52px;
  --theme-panel: #211d1e;
  --theme-surface: #292426;
  --theme-border: #403638;
  --theme-text: #eee5e6;
  --theme-muted: #a7979a;
  --theme-accent: #bd7782;

  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--theme-panel);
  color: var(--theme-text);
}

.message {
  padding: 2rem;
  color: var(--theme-text);
}

/* Course topbar */
.topbar {
  position: relative;
  flex-shrink: 0;
  height: var(--topbar-h);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: .75rem;
  padding: 0 1rem;
  background: #292426;
  border-bottom: 1px solid var(--theme-border);
}

.course-title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-family: Georgia, serif;
  font-size: 1.05rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #f1dadd;
}

.bar-btn {
  width: auto;
  margin: 0;
  padding: .4rem .8rem;
  border: 1px solid var(--theme-border);
  border-radius: 6px;
  background: #332a2d;
  color: var(--theme-text);
  font-size: .95rem;
  cursor: pointer;
}

.bar-btn:hover {
  background: #443438;
  border-color: #75434a;
}

/* Main layout */
.layout {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* Sidebar: independent scrolling */
.sidebar {
  width: 260px;
  flex-shrink: 0;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  border-right: 1px solid var(--theme-border);
  background: #211d1e;
}

.sidebar.drawer {
  position: fixed;
  top: 0;
  left: 0;
  height: 100dvh;
  width: min(80vw, 300px);
  z-index: 40;
  box-shadow: 4px 0 16px rgba(0,0,0,.4);
}

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgba(0,0,0,.55);
}

/* Main workspace: independent scrolling */
.body {
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 20px 28px;
  overscroll-behavior: contain;
}

/* Workspace heading */
.workspace-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.group-heading {
  min-width: 0;
  margin: 0;
  font-family: Georgia, serif;
  font-size: 1.2rem;
  color: #f1dadd;
}

.group-heading span {
  font-family: inherit;
  font-size: .88rem;
  font-weight: 400;
  color: var(--theme-muted);
}

/* Pin current view */
.pin {
  all: unset;
  cursor: pointer;
  margin-left: .4rem;
  padding: .15rem .35rem;
  border-radius: 6px;
  font-size: 1rem;
  line-height: 1;
  vertical-align: middle;
  filter: grayscale(1);
  opacity: .4;
  transition: opacity .15s, filter .15s;
}

.pin:hover {
  opacity: .8;
}

.pin.active {
  filter: none;
  opacity: 1;
}

.pin:focus-visible {
  outline: 2px solid var(--theme-accent);
}

/* Add Content */
.add-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  flex-shrink: 0;
  padding: 9px 15px;
  border: 1px solid #75434a;
  border-radius: 7px;
  background: #512b30;
  color: #f4dfe1;
  font-size: .82rem;
  font-weight: 700;
  cursor: pointer;
  transition: background .15s, border-color .15s;
}

.add-content span {
  font-size: 1.1rem;
  line-height: 1;
}

.add-content:hover {
  background: #693840;
  border-color: #a45c67;
}

/* Responsive */
@media(max-width:768px) {
  .body {
    padding: 14px;
  }

  .workspace-heading {
    align-items: flex-start;
  }

  .group-heading {
    font-size: 1.05rem;
  }

  .add-content {
    padding: 8px 11px;
    font-size: .78rem;
  }
}

@media(max-width:480px) {
  .workspace-heading {
    flex-wrap: wrap;
  }

  .add-content {
    margin-left: auto;
  }
}

</style>