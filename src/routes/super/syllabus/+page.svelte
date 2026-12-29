<script>
	import { onMount } from "svelte";
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";
	import { config } from "$lib/config.js";

	import RightPanel from "../components/RightPanel.svelte";
	import ConfirmDialog from "../components/ConfirmDialog.svelte";

	import CourseSelector from "./components/CourseSelector.svelte";
	import CourseForm from "./components/CourseForm.svelte";
	import GroupList from "./components/GroupList.svelte";
	import GroupForm from "./components/GroupForm.svelte";
	import GroupOrder from "./components/GroupOrder.svelte";
	import DeckList from "./components/DeckList.svelte";
	import DeckForm from "./components/DeckForm.svelte";
	import DeckDetails from "./components/DeckDetails.svelte";
	import DeckTransfer from "./components/DeckTransfer.svelte";

	const api = (action, payload = {}) => send("super.syllabus", action, payload);

	const PANELS = {
		courseCreate: { title: "New Course", form: "course-form", save: "Create Course" },
		courseEdit: { title: "Course settings", form: "course-form", save: "Save Course" },
		groupCreate: { title: "Add Group", form: "group-form", save: "Create Group" },
		groupEdit: { title: "Edit Group", form: "group-form", save: "Save Group" },
		groupOrder: { title: "Reorder Groups", form: "group-order-form", save: "Save order" },
		deckCreate: { title: "Add Deck", form: "deck-form", save: "Create Deck" },
		deckEdit: { title: "Edit Deck metadata", form: "deck-form", save: "Save Deck" },
		deckDetails: { title: "Deck details" },
		deckCopy: { title: "Copy Deck", form: "deck-transfer-form", save: "Copy Deck" },
		deckMove: { title: "Move Deck", form: "deck-transfer-form", save: "Move Deck" }
	};

	const PREVIEW_ROUTES = {
		PLAYER: "player?lesson=",
		ARTICLE: "articles?article=",
		MCQ: "mcq?mcq="
	};

	// Workspace data
	let courses = $state([]);
	let groups = $state([]);
	let decks = $state([]);
	let courseSlug = $state("");
	let groupSlug = $state("");
	let pinnedGroup = $state("");
	let loading = $state(true);
	let loadingItems = $state(false);
	let error = $state("");
	let notice = $state("");
	let noticeError = $state(false);
	let requestId = 0;

	// Panel state
	let panel = $state("");
	let panelItem = $state(null);
	let panelError = $state("");
	let panelLoading = $state(false);
	let panelFailed = $state(false);
	let panelRequest = 0;
	let busy = $state(false);

	// Transfer state
	let transferGroups = $state([]);
	let transferLoading = $state(false);
	let transferRequest = 0;

	// Confirmation state
	let confirmation = $state(null);

	// Derived views
	let panelInfo = $derived(PANELS[panel] ?? {});
	let selectedCourse = $derived(courses.find(c => c.slug === courseSlug));
	let selectedGroup = $derived(groups.find(g => g.slug === groupSlug));
	let groupNames = $derived(Object.fromEntries(groups.map(g => [g.slug, g.title])));
	let visibleDecks = $derived(groupSlug ? decks.filter(d => d.groupSlug === groupSlug) : decks);

	let counts = $derived.by(() => {
		const result = Object.create(null);
		for (const deck of decks)
			result[deck.groupSlug] = (result[deck.groupSlug] ?? 0) + 1;
		return result;
	});

	// URL and pin
	const pinKey = slug => `taleem.super.syllabus.pin.${slug}`;

	function readPin(slug) {
		try { return localStorage.getItem(pinKey(slug)) ?? ""; }
		catch { return ""; }
	}

	function togglePin() {
		if (!groupSlug) return;
		try {
			if (pinnedGroup === groupSlug) {
				localStorage.removeItem(pinKey(courseSlug));
				pinnedGroup = "";
			} else {
				localStorage.setItem(pinKey(courseSlug), groupSlug);
				pinnedGroup = groupSlug;
			}
		} catch {
			showNotice("Unable to save pinned Group.", true);
		}
	}

	function syncUrl() {
		const url = new URL(page.url);
		if (courseSlug) url.searchParams.set("course", courseSlug);
		else url.searchParams.delete("course");
		if (groupSlug) url.searchParams.set("group", groupSlug);
		else url.searchParams.delete("group");

		if (url.href !== page.url.href)
			goto(url, { replaceState: true, noScroll: true, keepFocus: true });
	}

	function selectGroup(slug) {
		groupSlug = slug;
		syncUrl();
	}

	function showNotice(message, failed = false) {
		notice = message;
		noticeError = failed;
	}

	// READ operations
	async function loadCourses(preferredCourse = courseSlug, preferredGroup = groupSlug) {
		loading = true;
		error = "";

		try {
			courses = await api("getCourses");
			const selected = courses.find(c => c.slug === preferredCourse) ?? courses[0];
			await selectCourse(
				selected?.slug ?? "",
				selected?.slug === preferredCourse ? preferredGroup : null
			);
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}

	async function selectCourse(slug, preferredGroup = null) {
		const request = ++requestId;
		courseSlug = slug;
		groupSlug = "";
		groups = [];
		decks = [];
		error = "";
		loadingItems = !!slug;
		pinnedGroup = readPin(slug);

		if (!slug) { syncUrl(); return; }

		try {
			const [groupData, deckData] = await Promise.all([
				api("getGroups", { courseId: slug }),
				api("getDecks", { courseSlug: slug })
			]);

			if (request !== requestId) return;

			groups = groupData;
			decks = deckData;

			const wanted = preferredGroup ?? pinnedGroup;
			groupSlug = groups.some(g => g.slug === wanted) ? wanted : "";
			syncUrl();
		} catch (err) {
			if (request === requestId) error = err.message;
		} finally {
			if (request === requestId) loadingItems = false;
		}
	}

	// Panel management
	function openPanel(name, item = null) {
		panelRequest++;
		transferRequest++;
		panel = name;
		panelItem = item;
		panelError = "";
		panelLoading = false;
		panelFailed = false;
		transferLoading = false;
		transferGroups = [];
	}

	function dismissPanel() {
		panelRequest++;
		transferRequest++;
		panel = "";
		panelItem = null;
		panelError = "";
	}

	function closePanel() {
		if (!busy) dismissPanel();
	}

	async function openDeck(name, item) {
		openPanel(name, item);
		const request = panelRequest;
		panelLoading = true;

		try {
			const data = await api("getDeck", { deckId: item.slug });
			if (request === panelRequest) panelItem = data;
		} catch (err) {
			if (request === panelRequest) {
				panelError = err.message;
				panelFailed = true;
			}
		} finally {
			if (request === panelRequest) panelLoading = false;
		}
	}

	function previewHref(deck) {
		const route = PREVIEW_ROUTES[deck?.type];
		return route ? `${config.basePath}/${route}${encodeURIComponent(deck.slug)}` : "";
	}

	// Copy and Move
	function openTransfer(name, item) {
		openPanel(name, item);
		transferGroups = [...groups];
	}

	async function loadTransferGroups(slug) {
		const request = ++transferRequest;
		transferLoading = true;
		transferGroups = [];
		panelError = "";

		try {
			const data = await api("getGroups", { courseId: slug });
			if (request === transferRequest) transferGroups = data;
		} catch (err) {
			if (request === transferRequest) panelError = err.message;
		} finally {
			if (request === transferRequest) transferLoading = false;
		}
	}

	async function copyDeck(item, destination) {
		const source = await api("getDeck", { deckId: item.slug });

		// Do not silently duplicate production audio dependencies.
		if (source.primaryAudioSlug || item.hasAudio)
			throw new Error("Copying audio-linked Decks requires a separate decision.");

		if (source.type === "PLAYER" && source.body) {
			let body;
			try { body = typeof source.body === "string" ? JSON.parse(source.body) : source.body; }
			catch { throw new Error("Source Deck JSON is invalid."); }

			if (body?.audio)
				throw new Error("Remove or resolve the source audio reference before copying.");
		}

		return api("createDeck", {
			...destination,
			title: source.title,
			type: source.type,
			description: source.description,
			thumbnail: source.thumbnail,
			body: source.body,
			narration: source.narration,
			tags: source.tags ?? [],
			allowCommunication: source.allowCommunication
		});
	}

	// All form submissions
	async function savePanel(data) {
		if (busy || panelLoading || panelFailed || transferLoading) return;

		busy = true;
		panelError = "";
		let nextCourse = courseSlug;
		let nextGroup = groupSlug;
		let message = "Saved successfully.";

		try {
			switch (panel) {
				case "courseCreate":
					await api("createCourse", data);
					nextCourse = data.slug;
					nextGroup = "";
					message = "Course created.";
					break;

				case "courseEdit": {
					const { slug, ...changes } = data;
					await api("updateCourse", { courseId: panelItem.slug, changes });
					message = "Course updated.";
					break;
				}

				case "groupCreate":
					await api("createGroup", data);
					nextGroup = data.slug;
					message = "Group created.";
					break;

				case "groupEdit":
					await api("updateGroup", { groupId: panelItem.id, changes: data });
					message = "Group updated.";
					break;

				case "groupOrder":
					await api("reorderGroups", { courseId: courseSlug, slugs: data });
					message = "Group order saved.";
					break;

				case "deckCreate":
					await api("createDeck", data);
					nextGroup = data.groupSlug;
					message = "Deck created.";
					break;

				case "deckEdit":
					await api("updateDeck", { deckId: panelItem.slug, changes: data });
					message = "Deck metadata updated.";
					break;

				case "deckMove":
					await api("updateDeck", { deckId: panelItem.slug, changes: data });
					message = "Deck moved.";
					break;

				case "deckCopy":
					await copyDeck(panelItem, data);
					message = "Deck copied.";
					break;

				default:
					throw new Error("Unknown Syllabus operation.");
			}

			dismissPanel();
			showNotice(message);
			await loadCourses(nextCourse, nextGroup);

		} catch (err) {
			panelError = err.message;
		} finally {
			busy = false;
		}
	}

	// Destructive operations
	function requestConfirmation(action, item) {
		const archive = action === "archiveDeck";

		confirmation = {
			action,
			item,
			title: archive ? "Archive Deck" : "Confirm deletion",
			message: archive
				? `Archive "${item.title}"?`
				: `Permanently delete "${item.title}"?`,
			label: archive ? "Archive" : "Delete"
		};
	}

	async function confirmOperation() {
		if (!confirmation || busy) return;

		const { action, item } = confirmation;
		busy = true;
		let nextCourse = courseSlug;
		let nextGroup = groupSlug;

		try {
			switch (action) {
				case "deleteCourse":
					await api("deleteCourse", { courseId: item.slug });
					nextCourse = "";
					nextGroup = "";
					break;

				case "deleteGroup":
					await api("deleteGroup", { groupId: item.id });
					if (groupSlug === item.slug) nextGroup = "";
					break;

				case "deleteDeck":
					await api("deleteDeck", { deckId: item.slug });
					break;

				case "archiveDeck":
					await api("archiveDeck", { deckId: item.slug });
					break;

				default:
					throw new Error("Unknown operation.");
			}

			confirmation = null;
			dismissPanel();
			showNotice(action === "archiveDeck" ? "Deck archived." : "Deleted successfully.");
			await loadCourses(nextCourse, nextGroup);

		} catch (err) {
			confirmation = null;
			if (panel) panelError = err.message;
			else showNotice(err.message, true);
		} finally {
			busy = false;
		}
	}

	onMount(() => {
		loadCourses(
			page.url.searchParams.get("course") ?? "",
			page.url.searchParams.get("group")
		);
	});
</script>

<svelte:head>
	<title>Syllabus | Taleem Super</title>
</svelte:head>

<div class="syllabus">

	<header class="heading">
		<h1>Syllabus</h1>
		<button class="action primary" onclick={() => openPanel("courseCreate")}>+ New Course</button>
	</header>

	<div class="course-bar">
		<CourseSelector {courses} value={courseSlug} disabled={loading}
			onSelect={selectCourse}/>

		<div class="actions">
			{#if groupSlug}
				<button class="action" aria-pressed={pinnedGroup === groupSlug} onclick={togglePin}>
					📌 {pinnedGroup === groupSlug ? "Unpin Group" : "Pin Group"}
				</button>
			{/if}

			<button class="action" disabled={!selectedCourse}
				onclick={() => openPanel("courseEdit", selectedCourse)}>
				⚙ Course settings
			</button>
		</div>
	</div>

	{#if notice}
		<div class="notice" class:failed={noticeError} role="status">
			<span>{notice}</span>
			<button class="dismiss" aria-label="Dismiss message" onclick={() => notice = ""}>×</button>
		</div>
	{/if}

	{#if error}
		<div class="error">
			{error}
			<button class="action" onclick={() => loadCourses()}>Retry</button>
		</div>
	{:else if loading || loadingItems}
		<p class="message">Loading syllabus...</p>
	{:else if !courseSlug}
		<p class="message">No courses available.</p>
	{:else}
		<div class="layout">

			<GroupList {groups} selected={groupSlug} {counts} total={decks.length}
				onSelect={selectGroup}
				onCreate={() => openPanel("groupCreate")}
				onReorder={() => openPanel("groupOrder")}
				onEdit={group => openPanel("groupEdit", group)}
				onDelete={group => requestConfirmation("deleteGroup", group)}/>

			<DeckList items={visibleDecks}
				title={selectedGroup?.title ?? "All lessons"}
				showGroup={!groupSlug} {groupNames}
				canCreate={groups.length > 0}
				onRefresh={() => loadCourses()}
				onCreate={() => openPanel("deckCreate")}
				onDetails={deck => openDeck("deckDetails", deck)}
				onEdit={deck => openDeck("deckEdit", deck)}
				onCopy={deck => openTransfer("deckCopy", deck)}
				onMove={deck => openTransfer("deckMove", deck)}
				onArchive={deck => requestConfirmation("archiveDeck", deck)}
				onDelete={deck => requestConfirmation("deleteDeck", deck)}/>

		</div>
	{/if}
</div>

<!-- ONE RIGHT PANEL -->
{#if panel}
	<RightPanel open={true} title={panelInfo.title} onClose={closePanel}>

		{#if panelLoading}
			<p class="message">Loading...</p>

		{:else if panelFailed}
			<p class="error">{panelError}</p>

		{:else if panel === "courseCreate" || panel === "courseEdit"}
			<CourseForm course={panelItem} {busy} error={panelError} onSave={savePanel}/>

		{:else if panel === "groupCreate" || panel === "groupEdit"}
			<GroupForm group={panelItem} {courseSlug}
				courseTitle={selectedCourse?.title}
				{busy} error={panelError} onSave={savePanel}/>

		{:else if panel === "groupOrder"}
			<GroupOrder {groups} {busy} error={panelError} onSave={savePanel}/>

		{:else if panel === "deckCreate" || panel === "deckEdit"}
			<DeckForm deck={panelItem} {courseSlug}
				courseTitle={selectedCourse?.title}
				{groups} selectedGroup={groupSlug}
				{busy} error={panelError} onSave={savePanel}/>

		{:else if panel === "deckDetails"}
			<DeckDetails deck={panelItem}
				courseTitle={selectedCourse?.title}
				groupTitle={groupNames[panelItem?.groupSlug]}
				previewHref={previewHref(panelItem)}/>

		{:else if panel === "deckCopy" || panel === "deckMove"}
			<DeckTransfer mode={panel === "deckCopy" ? "copy" : "move"}
				deck={panelItem} {courses} groups={transferGroups}
				{busy} loadingGroups={transferLoading} error={panelError}
				onCourseChange={loadTransferGroups} onSave={savePanel}/>
		{/if}

		{#snippet footer()}

			{#if panel === "courseEdit"}
				<button class="action danger" disabled={busy}
					onclick={() => requestConfirmation("deleteCourse", panelItem)}>
					Delete Course
				</button>
			{/if}

			<div class="footer-actions">
				<button class="action" disabled={busy} onclick={closePanel}>
					{panelInfo.form ? "Cancel" : "Close"}
				</button>

				{#if panelInfo.form}
					<button class="action primary" type="submit" form={panelInfo.form}
						disabled={busy || panelLoading || panelFailed || transferLoading}>
						{busy ? "Saving..." : panelInfo.save}
					</button>
				{/if}
			</div>

		{/snippet}
	</RightPanel>
{/if}

<!-- ONE CONFIRMATION DIALOG -->
<ConfirmDialog open={!!confirmation}
	title={confirmation?.title ?? ""}
	message={confirmation?.message ?? ""}
	confirmLabel={confirmation?.label ?? "Confirm"}
	danger={true}
	{busy}
	onClose={() => confirmation = null}
	onConfirm={confirmOperation}/>

<style>
	.syllabus { padding:24px; max-width:1600px; margin:0 auto; }

	h1 { margin:0; color:var(--text); font-size:28px; }

	.heading,.course-bar {
		display:flex; justify-content:space-between; align-items:center;
		gap:15px; flex-wrap:wrap;
	}
	.heading { margin-bottom:20px; }
	.course-bar { padding:16px 0; margin-bottom:22px; border-bottom:1px solid var(--border); }

	.layout { display:grid; grid-template-columns:240px minmax(0,1fr); align-items:start; gap:20px; }

	.actions,.footer-actions { display:flex; gap:8px; align-items:center; }
	.footer-actions { margin-left:auto; }

	.action {
		width:auto; margin:0; padding:9px 14px; font-size:13px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px; cursor:pointer;
	}
	.action:hover { background:#49373b; }
	.action.primary { background:var(--accent); }
	.action.danger { color:#f2a3aa; border-color:#78434a; }
	.action:disabled { opacity:.5; cursor:not-allowed; }

	.message { color:var(--muted); padding:20px; }
	.error,.notice {
		padding:12px 15px; margin-bottom:18px;
		border-radius:6px; font-size:13px;
	}
	.error,.notice.failed { background:#392629; color:#f2a3aa; border:1px solid #78434a; }
	.notice {
		display:flex; align-items:center; justify-content:space-between;
		background:#243b32; border:1px solid #385e4d; color:#bce5d1;
	}
	.dismiss {
		background:transparent; border:0; color:inherit;
		width:auto; padding:0; margin:0; cursor:pointer; font-size:20px;
	}

	@media(max-width:900px) {
		.layout { grid-template-columns:1fr; }
		.syllabus { padding:15px; }
	}
</style>