

<script>
	import { page } from "$app/state";
	import { send } from "$lib/send";

	const courseSlug = page.url.searchParams.get("course");
	const STATUSES = [
		{ key: "OPEN", label: "Open" },
		{ key: "ANSWERED", label: "Answered" },
		{ key: "CLOSED", label: "Closed" },
		{ key: "", label: "All" }
	];
	const PAGE_SIZE = 20;

	let status = $state("OPEN");
	let pageNo = $state(1);
	let data = $state({ items: [], total: 0, pages: 1 });
	let loading = $state(true);
	let error = $state("");
	let drafts = $state({});
	let savingId = $state(null);

	function normalize(res) {
		if (Array.isArray(res)) return { items: res, total: res.length, pages: 1 };
		const items = res?.items ?? [];
		const total = res?.total ?? items.length;
		const pages = res?.pages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
		return { items, total, pages };
	}

	async function load() {
		loading = true;
		error = "";
		try {
			const res = await send("inquiry", "list", {
				courseSlug: courseSlug || undefined,
				status: status || undefined,
				page: pageNo,
				pageSize: PAGE_SIZE
			});
			data = normalize(res);
			drafts = Object.fromEntries(data.items.map((i) => [i.id, i.reply ?? ""]));
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		status; pageNo;
		load();
	});

	function setStatusFilter(s) {
		status = s;
		pageNo = 1;
	}

	async function reply(item) {
		const text = (drafts[item.id] ?? "").trim();
		if (!text) return alert("Write a reply first.");
		savingId = item.id;
		try {
			const updated = await send("inquiry", "reply", { id: item.id, reply: text });
			data.items = data.items.map((i) => (i.id === item.id ? { ...i, ...updated } : i));
		} catch (err) {
			alert(err.message);
		} finally {
			savingId = null;
		}
	}

	async function setItemStatus(item, newStatus) {
		savingId = item.id;
		try {
			const updated = await send("inquiry", "setStatus", { id: item.id, status: newStatus });
			data.items = data.items.map((i) => (i.id === item.id ? { ...i, ...updated } : i));
		} catch (err) {
			alert(err.message);
		} finally {
			savingId = null;
		}
	}

	const when = (d) => (d ? new Date(d).toLocaleString() : "");
</script>

<main class="feed">
	<header class="head">
		<div>
			<h1>Student messages</h1>
			<p class="subtitle">
				{#if courseSlug}
					Messages for <strong>{courseSlug}</strong>
				{:else}
					All messages (super admin)
				{/if}
				· {data.total} total
			</p>
		</div>
	</header>

	<div class="tabs">
		{#each STATUSES as s}
			<button class="tab" class:active={status === s.key} onclick={() => setStatusFilter(s.key)}>
				{s.label}
			</button>
		{/each}
	</div>

	{#if loading}
		<p class="muted">Loading…</p>
	{:else if error}
		<p class="error">{error}</p>
	{:else if data.items.length === 0}
		<article class="card empty">No messages here.</article>
	{:else}
		{#each data.items as item (item.id)}
			<article class="card">
				<div class="header">
					<div>
						<div class="user">👤 {item.user?.email ?? item.userId}</div>
						{#if item.courseSlug}
							<div class="course">📘 {item.courseSlug}</div>
						{/if}
					</div>
					<div class="right">
						<span class="badge {item.status.toLowerCase()}">{item.status}</span>
						<div class="time">{when(item.createdAt)}</div>
					</div>
				</div>

				<div class="message">{item.message}</div>

				{#if item.status === "ANSWERED" && item.repliedAt}
					<p class="meta">
						Replied by {item.repliedBy} · {when(item.repliedAt)}
						{#if item.replyReadAt}· seen by student{/if}
					</p>
				{/if}

				<label class="reply-label">
					Reply
					<textarea class="reply-input" bind:value={drafts[item.id]}></textarea>
				</label>

				<div class="actions">
					{#if item.status !== "CLOSED"}
						<button class="ghost" disabled={savingId === item.id} onclick={() => setItemStatus(item, "CLOSED")}>
							Close
						</button>
					{:else}
						<button class="ghost" disabled={savingId === item.id} onclick={() => setItemStatus(item, "OPEN")}>
							Reopen
						</button>
					{/if}
					<button disabled={savingId === item.id} onclick={() => reply(item)}>
						{savingId === item.id ? "Saving…" : item.reply ? "Update reply" : "Send reply"}
					</button>
				</div>
			</article>
		{/each}

		{#if data.pages > 1}
			<div class="pager">
				<button class="ghost" disabled={pageNo <= 1} onclick={() => pageNo--}>← Prev</button>
				<span>Page {pageNo} of {data.pages}</span>
				<button class="ghost" disabled={pageNo >= data.pages} onclick={() => pageNo++}>Next →</button>
			</div>
		{/if}
	{/if}
</main>

<style>
	.feed{width:min(95vw,900px);margin:0 auto;padding:1.5rem 1rem 3rem;box-sizing:border-box;color:#eee5e6}
	.head{display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem}
	h1{margin:0;font-size:1.55rem;color:#f5e9ea}
	.subtitle{margin:.4rem 0 0;color:#a99799;font-size:.85rem}
	.subtitle strong{color:#e6c6ca}
	.tabs{display:flex;gap:.45rem;flex-wrap:wrap;margin-bottom:1.25rem}
	.tab{width:auto;margin:0;padding:.4rem .9rem;border:1px solid #514044;border-radius:999px;background:#302729;color:#d9c9cb;font-size:.85rem;cursor:pointer}
	.tab:hover{border-color:#a85c68}
	.tab.active{border-color:#96515d;background:#743b45;color:#fff}
	.card{margin-bottom:1rem;padding:1rem;border:1px solid #49383c;border-radius:12px;background:#2a2325}
	.header{display:flex;justify-content:space-between;gap:1rem;margin-bottom:.75rem}
	.user{font-weight:600;color:#f0e4e5}
	.course{margin-top:.2rem;color:#c19da2;font-size:.85rem}
	.right{text-align:right}
	.time{margin-top:.3rem;color:#a99799;font-size:.8rem;white-space:nowrap}
	.badge{display:inline-block;padding:.15rem .55rem;border-radius:999px;font-size:.7rem;font-weight:700;letter-spacing:.04em}
	.badge.open{background:#493a20;color:#edc36e}
	.badge.answered{background:#304a37;color:#9bd2a7}
	.badge.closed{background:#383a43;color:#cbd5e1}
	.message{margin-bottom:.75rem;color:#eee5e6;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
	.meta{margin:0 0 .75rem;color:#a99799;font-size:.8rem}
	.reply-label{display:grid;gap:.4rem;margin-bottom:.75rem;color:#d9c9cb;font-size:.85rem;font-weight:600}
	.reply-input{box-sizing:border-box;width:100%;min-height:80px;padding:.65rem .75rem;border:1px solid #514044;border-radius:8px;background:#211d1e;color:#f1e6e7;font:inherit;resize:vertical}
	.reply-input:focus{outline:1px solid #a85c68;border-color:#a85c68}
	.actions{display:flex;justify-content:flex-end;gap:.5rem}
	button:not(.tab){width:auto;margin:0;padding:.5rem 1rem;border:1px solid #96515d;border-radius:7px;background:#743b45;color:#fff;font:inherit;font-size:.85rem;font-weight:600;cursor:pointer}
	button:not(.tab):hover:not(:disabled){background:#884854}
	button.ghost{border:1px solid #594349;background:transparent;color:#e1d1d3}
	button.ghost:hover:not(:disabled){border-color:#a85c68;background:#35292c}
	button:disabled{opacity:.5;cursor:default}
	.pager{display:flex;justify-content:center;align-items:center;gap:1rem;margin-top:1.25rem;color:#c6b4b7}
	.empty{color:#bca9ac;text-align:center;padding:2rem}
	.muted{color:#a99799}
	.error{color:#ed777d}
	@media(max-width:600px){.feed{padding:1rem .75rem 3rem}.header{gap:.5rem}.actions{flex-wrap:wrap}}
</style>
