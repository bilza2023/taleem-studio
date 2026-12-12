<script>
	// /home/bilal-tariq/00--TALEEM/taleem/src/routes/super/edit/editor/+page.svelte

	import { page } from "$app/state";
	import { send } from "$lib/send";
	import { config } from "$lib/config.js";
	import Editor from "$lib/Editor/Editor.svelte";
// import { patchDeckV2 } from "$lib/Editor/js/patchDeckV2.js";

	let item = $state(null);
	let deck = $state({ deck: [] });

	let message = $state("Loading...");
	let loading = $state(true);

	async function load() {
		try {
			const course = page.url.searchParams.get("course");
			const group = page.url.searchParams.get("group");
			const slug = page.url.searchParams.get("slug");

			if (!course || !group || !slug) {
				throw new Error("Course, group and slug are required");
			}

				const data = await send("library", "get", { slug });

			if (!data) {
				throw new Error(`"${slug}" not found`);
			}

			if (data.type !== "PLAYER") {
				throw new Error(
					`"${slug}" is a ${data.type}, not a Player. Use Edit Content instead.`
				);
			}

			item = data;

			// deck = patchDeckV2(data.body ? JSON.parse(data.body) : null);
			deck = data.body ? JSON.parse(data.body) : { slides: [] };

			message = "";
		} catch (error) {
			console.error(error);
			message = `Error: ${error.message}`;
		} finally {
			loading = false;
		}
	}


async function handleExport(presentation) {
    const changes = {
        title: item.title,
        description: item.description,
        thumbnail: item.thumbnail,
        body: JSON.stringify(presentation),
        status: item.status,
        sortOrder: item.sortOrder,
        allowCommunication: item.allowCommunication,
        meta: item.meta
    };

    const result = await send("library", "update", {
        slug: item.slug,
        changes
    });

    item = { ...item, ...result };

    return result;
}


	$effect(() => {
		load();
	});
</script>

<div class="page">
	{#if loading || message}

		<p class="message">{message}</p>

	{:else}

		<div class="identity">
			<div><strong>Slug:</strong> {item.slug}</div>
			<div><strong>Course:</strong> {item.courseSlug}</div>
			<div><strong>Group:</strong> {item.groupSlug}</div>
			<a
				class="back"
				href={`${config.basePath}/super/edit/content?course=${encodeURIComponent(item.courseSlug)}&group=${encodeURIComponent(item.groupSlug)}&slug=${encodeURIComponent(item.slug)}`}
			>
				🛠️
			</a>
			<a
				class="back"
			href={`${config.basePath}/super/timings?slug=${encodeURIComponent(item.slug)}`}
			>
				⏱️
			</a>
			<a
				class="back"
			href={`${config.basePath}/player?lesson=${encodeURIComponent(item.slug)}`}
			>
				▶
			</a>
		</div>

		<Editor bind:deck onExport={handleExport} />

	{/if}
</div>

<style>

.page {
	width:100%;
	min-height:calc(100vh - 60px);
	box-sizing:border-box;
	padding:12px 18px 30px;
	color:#eee5e6;
	font-family:inherit;
}

.identity {
	display:flex;
	align-items:center;
	flex-wrap:wrap;
	gap:12px 22px;
	margin-bottom:12px;
	padding:11px 16px;
	background:#292426;
	border:1px solid #403638;
	border-radius:8px;
	color:#cbbfc1;
	font-size:.85rem;
}

.identity strong {
	color:#f1dadd;
}

.identity a.back {
	display:inline-flex;
	align-items:center;
	justify-content:center;
	min-width:38px;
	padding:7px 13px;
	border:1px solid #594044;
	border-radius:7px;
	background:#302629;
	color:#e5c4c8;
	text-decoration:none;
	font-size:.9rem;
	font-weight:600;
	line-height:1;
	transition:background .15s,border-color .15s,transform .15s;
}

.identity a.back:first-of-type {
	margin-left:auto;
}

.identity a.back:hover {
	background:#493036;
	border-color:#a45c67;
	transform:translateY(-1px);
}

.message {
	max-width:800px;
	margin:40px auto;
	padding:14px 18px;
	background:#302629;
	color:#e8c6cb;
	border:1px solid #594044;
	border-radius:8px;
	font-size:.9rem;
}

@media(max-width:700px) {
	.page { padding:10px; }
	.identity { gap:10px; }
	.identity a.back:first-of-type { margin-left:0; }
}

</style>