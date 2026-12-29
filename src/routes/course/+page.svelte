<script>
	
	import HomeLinks from "$lib/components/HomeLinks.svelte";
	import GroupSidebar from "./GroupSidebar.svelte";
	import CourseHero from "$lib/components/CourseHero.svelte";
	import Footer from "$lib/components/Footer.svelte";
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";

	let course = $state(null);
	let groupings = $state([]);
	let items = $state([]);
	let loaded = $state(false);
	let error = $state("");

	let sidebarOpen = $state(true);
	let isMobile = $state(false);
	let showInfo = $state(false);

	// URL is the source of truth for course + group
	let courseSlug = $derived(page.url.searchParams.get("course"));
	let selectedGroup = $derived(page.url.searchParams.get("group") ?? "");

	let visibleItems = $derived(
		selectedGroup
			? items.filter(item => item.groupSlug === selectedGroup)
			: items
	);

		let publishedItems = $derived(items.filter(item => item.status === "PUBLISHED"));

	let readyCount = $derived(
		visibleItems.filter(item => item.status === "PUBLISHED").length
	);

	let counts = $derived.by(() => {
		const c = {};
		for (const item of publishedItems) {
			c[item.groupSlug] = (c[item.groupSlug] ?? 0) + 1;
		}
		return c;
	});

	let selectedTitle = $derived(
		selectedGroup
			? (groupings.find(g => g.slug === selectedGroup)?.title ?? selectedGroup)
			: "All lessons"
	);

	async function loadLibrary(slug) {
		try {
			error = "";
			loaded = false;

const [courseData, groups] = await Promise.all([
    send("public.syllabus", "getCourse", { courseId: slug }),
    send("public.syllabus", "getGroups", { courseId: slug })
]);

const list = (await Promise.all(
    groups.map(group => send("public.syllabus", "getDecks", { groupId: group.id }))
)).flat();

			if (!courseData) {
				error = `Course "${slug}" not found.`;
				return;
			}

			course = courseData;
			groupings = groups;
			items = list.map(item => ({ ...item, image: item.thumbnail }));
			loaded = true;
		} catch (err) {
			error = err.message;
		}
	}

	// reruns only when the course slug changes, not the group
	$effect(() => {
		if (courseSlug) {
			loadLibrary(courseSlug);
		} else {
			error = "No course specified.";
		}
	});

	// desktop: sidebar open, mobile: closed drawer
	$effect(() => {
		const mq = window.matchMedia("(max-width: 768px)");
		const apply = () => {
			isMobile = mq.matches;
			sidebarOpen = !mq.matches;
		};
		apply();
		mq.addEventListener("change", apply);
		return () => mq.removeEventListener("change", apply);
	});

	function selectGroup(slug) {
		const url = new URL(page.url);
		if (slug) url.searchParams.set("group", slug);
		else url.searchParams.delete("group");

		// replaceState: switching groups doesn't flood history,
		// but "back" from a lesson still returns to this group
		goto(url, { replaceState: true, keepFocus: true });

		if (isMobile) sidebarOpen = false;
	}

	function onKeydown(e) {
		if (e.key !== "Escape") return;
		showInfo = false;
		if (isMobile) sidebarOpen = false;
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if error}
	<p class="message">{error}</p>
{:else if !loaded}
	<p class="message">Loading...</p>
{:else}
	<div class="course-page">
		<header class="topbar">
			<button
				class="bar-btn"
				onclick={() => (sidebarOpen = !sidebarOpen)}
				aria-label="Toggle exercises"
				aria-expanded={sidebarOpen}
			>☰</button>

			<h1 class="course-title">{course.title ?? courseSlug}</h1>

			<button class="bar-btn" onclick={() => (showInfo = true)}>
				Course info
			</button>
		</header>

		<div class="layout">
			{#if sidebarOpen}
				{#if isMobile}
					<div
						class="backdrop"
						role="presentation"
						onclick={() => (sidebarOpen = false)}
					></div>
				{/if}

				<aside class="sidebar" class:drawer={isMobile}>
					<GroupSidebar
						groups={groupings}
						{counts}
						total={publishedItems.length}
						value={selectedGroup}
						onSelect={selectGroup}
					/>
				</aside>
			{/if}

						<div class="body">
				<h2 class="group-heading">
					{selectedTitle}
					{#if visibleItems.length > 0}
						<span>· {readyCount} of {visibleItems.length} ready</span>
					{/if}
				</h2>

				{#if visibleItems.length > 0}
					<HomeLinks homeLinks={visibleItems} />
				{:else}
					<div class="coming-soon">
						<div class="cs-icon">⏳</div>
						<p class="cs-tag">Coming soon</p>
						<h3 class="cs-title">Lessons for {selectedTitle} are on their way</h3>
						<p class="cs-text">
							We're preparing a step-by-step presentation for every question
							in this exercise. Each one is checked and narrated before it
							goes live.
						</p>
						{#if items.length > 0}
							<button class="cs-btn" onclick={() => selectGroup("")}>
								▶ Watch available lessons
							</button>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>

	{#if showInfo}
		<div
			class="overlay"
			role="presentation"
			onclick={(e) => { if (e.target === e.currentTarget) showInfo = false; }}
		>
			<div class="info-panel" role="dialog" aria-modal="true">
				<button
					class="close"
					onclick={() => (showInfo = false)}
					aria-label="Close"
				>✕</button>
				<CourseHero {course} lessonCount={publishedItems.length} />
				<!-- <CourseHero {course} lessonCount={items.length} /> -->
			</div>
		</div>
	{/if}

	<br />
	<Footer />
{/if}

<style>
	/* ---------- coming soon ---------- */
	.coming-soon {
		max-width: 560px;
		margin: 2.5rem auto;
		padding: 2rem 1.75rem;
		text-align: center;
		border-radius: 16px;
		border: 1px solid rgba(245, 184, 46, 0.35);
		background:
			radial-gradient(circle at top, rgba(245, 184, 46, 0.18), transparent 60%),
			linear-gradient(135deg, rgba(99, 102, 241, 0.18), rgba(16, 185, 129, 0.12));
		box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
	}

	.cs-icon {
		font-size: 2.5rem;
		line-height: 1;
		margin-bottom: .75rem;
	}

	.cs-tag {
		display: inline-block;
		margin: 0 0 .75rem;
		padding: .2rem .75rem;
		border-radius: 999px;
		background: #f5b82e;
		color: #1a1a1a;
		font-size: .75rem;
		font-weight: 700;
		letter-spacing: .08em;
		text-transform: uppercase;
	}

	.cs-title {
		margin: 0 0 .75rem;
		font-size: 1.35rem;
		color: #ffffff;
	}

	.cs-text {
		margin: 0 auto 1.5rem;
		max-width: 440px;
		line-height: 1.6;
		color: #dfe6f5;
		opacity: .9;
	}

	.cs-btn {
		width: auto;
		margin: 0;
		padding: .6rem 1.4rem;
		border: none;
		border-radius: 999px;
		background: linear-gradient(135deg, #10b981, #059669);
		color: #fff;
		font-weight: 600;
		cursor: pointer;
	}

	.cs-btn:hover {
		filter: brightness(1.1);
	}
	.course-page {
		--topbar-h: 52px;
		min-height: 100vh;
		background: var(--theme-panel);
		color: var(--theme-text);
	}

	.message {
		padding: 2rem;
	}

	/* ---------- top bar ---------- */
	.topbar {
		position: sticky;
		top: 0;
		z-index: 20;
		height: var(--topbar-h);
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: .75rem;
		padding: 0 1rem;
		background: var(--theme-panel);
		border-bottom: 1px solid var(--theme-border);
	}

	.course-title {
		flex: 1;
		margin: 0;
		font-size: 1.1rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.bar-btn {
		width: auto;
		margin: 0;
		padding: .35rem .8rem;
		font-size: .9rem;
	}

	/* ---------- layout ---------- */
	.layout {
		display: flex;
		align-items: flex-start;
	}

	.sidebar {
		width: 260px;
		flex-shrink: 0;
		position: sticky;
		top: var(--topbar-h);
		height: calc(100vh - var(--topbar-h));
		overflow-y: auto;
		border-right: 1px solid var(--theme-border);
		background: var(--theme-panel);
	}

	/* mobile: slide-over drawer */
	.sidebar.drawer {
		position: fixed;
		top: 0;
		left: 0;
		height: 100vh;
		width: min(80vw, 300px);
		z-index: 40;
		box-shadow: 4px 0 16px rgba(0, 0, 0, 0.4);
	}

	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 30;
		background: rgba(0, 0, 0, 0.5);
	}

	.body {
		flex: 1;
		min-width: 0;
		padding: 1rem;
	}

	.group-heading {
		margin: 0;
		font-size: 1.25rem;
	}

	.group-heading span {
		font-size: .9rem;
		font-weight: 400;
		opacity: .65;
	}

	/* ---------- course info panel ---------- */
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 4rem 1rem;
		overflow-y: auto;
		background: rgba(0, 0, 0, 0.6);
	}

	.info-panel {
		position: relative;
		width: min(100%, 900px);
		box-sizing: border-box;
		padding: 1rem;
		background: var(--theme-panel);
		border: 1px solid var(--theme-border);
		border-radius: 12px;
	}

	.close {
		position: absolute;
		top: .5rem;
		right: .5rem;
		z-index: 1;
		width: auto;
		margin: 0;
		padding: .25rem .6rem;
	}
</style>