
<script>
	// src/routes/super/edit/course/+page.svelte
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";
	import ImagePicker from "$lib/components/ImagePicker.svelte";

	let courseSlug = $derived(page.url.searchParams.get("slug") ?? "");

	let form = $state({
		slug: "",
		title: "",
		description: "",
		thumbnail: "",
		access: "OPEN",
		isActive: true,
		price: 0
	});

	let loading = $state(true);
	let saving = $state(false);
	let error = $state("");
	let message = $state("");

	async function load() {
		loading = true;
		error = "";

		try {
			if (!courseSlug) throw new Error("No course specified.");

			const data = await send("course", "get", { slug: courseSlug });
			if (!data) throw new Error(`Course "${courseSlug}" not found.`);

			form = {
				slug: data.slug,
				title: data.title ?? "",
				description: data.description ?? "",
				thumbnail: data.thumbnail ?? "",
				access: data.access ?? "OPEN",
				isActive: data.isActive ?? true,
				price: data.price ?? 0
			};
		} catch (err) {
			error = err.message || "Unable to load course.";
		} finally {
			loading = false;
		}
	}

	function useThumbnail(slug) {
		form.thumbnail = slug;
	}

	async function save() {
		error = "";
		message = "";

		if (!form.title.trim()) {
			error = "Course title is required.";
			return;
		}

		const price = Number(form.price);
		if (!Number.isInteger(price) || price < 0) {
			error = "Price must be a non-negative whole number.";
			return;
		}

		saving = true;

		try {
			await send("course", "update", {
				slug: form.slug,
				changes: {
					title: form.title.trim(),
					description: form.description,
					thumbnail: form.thumbnail,
					access: form.access,
					isActive: form.isActive,
					price
				}
			});

			message = "Course updated successfully.";
		} catch (err) {
			error = err.message || "Unable to update course.";
		} finally {
			saving = false;
		}
	}

	$effect(() => {
		if (courseSlug) load();
		else {
			error = "No course specified.";
			loading = false;
		}
	});
</script>

<svelte:head>
	<title>Edit Course | Super Admin</title>
</svelte:head>

<main class="page">
	<header class="header">
		<div>
			<div class="eyebrow">COURSE MANAGEMENT</div>
			<h1>Edit Course</h1>
			<p>Manage course information, access and availability.</p>
		</div>
		<button class="back" onclick={() => goto("/super/courses")}>
			← Courses
		</button>
	</header>

	{#if loading}
		<div class="state">Loading course...</div>

	{:else if error && !form.slug}
		<div class="error">{error}</div>

	{:else}
		<form class="card" onsubmit={(e) => { e.preventDefault(); save(); }}>
			<div class="identity">
				<span>COURSE SLUG</span>
				<strong>{form.slug}</strong>
				<small>Permanent identifier. Cannot be changed.</small>
			</div>

			<div class="field">
				<label for="title">Course Title</label>
				<input id="title" bind:value={form.title} required placeholder="Class 10th Mathematics" />
			</div>

			<div class="field">
				<label for="description">Description</label>
				<textarea id="description" bind:value={form.description} rows="4" placeholder="Course description..."></textarea>
			</div>

			<div class="field">
				<label>Course Thumbnail</label>
				<ImagePicker value={form.thumbnail} onUse={useThumbnail} />
			</div>

			<div class="divider"></div>

			<h2>Access & Pricing</h2>

			<div class="field">
				<label for="access">Access Type</label>
				<select id="access" bind:value={form.access}>
					<option value="OPEN">Open — Public access</option>
					<option value="MEMBERS">Members — Registered members</option>
					<option value="SUBSCRIPTION">Subscription — Paid access</option>
				</select>
			</div>

			{#if form.access === "SUBSCRIPTION"}
				<div class="field">
					<label for="price">Price (PKR)</label>
					<input id="price" type="number" min="0" step="1" bind:value={form.price} />
					<small>Amount stored as an integer in the database.</small>
				</div>
			{/if}

			<div class="active-control">
				<div>
					<strong>Course Active</strong>
					<small>Inactive courses are not available to students.</small>
				</div>
				<input type="checkbox" bind:checked={form.isActive} />
			</div>

			{#if error}
				<p class="error">{error}</p>
			{/if}

			{#if message}
				<p class="success">{message}</p>
			{/if}

			<div class="actions">
				<button type="button" class="cancel" onclick={() => goto("/super/courses")}>
					Cancel
				</button>
				<button type="submit" class="save" disabled={saving}>
					{saving ? "Saving..." : "Save Course"}
				</button>
			</div>
		</form>
	{/if}
</main>

<style>
	.page {
		max-width: 850px;
		margin: 0 auto;
		padding: 32px 24px;
		color: #eee5e6;
		box-sizing: border-box;
	}

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 25px;
	}

	.eyebrow {
		color: #d17b84;
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 1.5px;
	}

	h1 {
		margin: 7px 0;
		color: #f1dadd;
		font-size: 25px;
	}

	.header p {
		margin: 0;
		color: #a7979a;
		font-size: 13px;
	}

	.card {
		padding: 24px;
		border: 1px solid #403638;
		border-radius: 12px;
		background: #292426;
		display: grid;
		gap: 20px;
	}

	.identity {
		display: grid;
		gap: 6px;
		padding: 13px 15px;
		border: 1px solid #493b3e;
		border-radius: 8px;
		background: #211d1e;
	}

	.identity span {
		color: #a7979a;
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 1px;
	}

	.identity strong {
		color: #e8c0c5;
		font-family: monospace;
		font-size: 14px;
	}

	small {
		color: #a7979a;
		font-size: 11px;
		font-weight: 400;
	}

	.field {
		display: grid;
		gap: 8px;
	}

	label {
		color: #e8dadd;
		font-size: 13px;
		font-weight: 700;
	}

	input:not([type="checkbox"]), textarea, select {
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		padding: 11px 13px;
		border: 1px solid #493b3e;
		border-radius: 7px;
		background: #211d1e;
		color: #eee5e6;
		font: inherit;
		font-size: 13px;
	}

	input:focus, textarea:focus, select:focus {
		outline: none;
		border-color: #b76570;
	}

	textarea {
		resize: vertical;
	}

	.divider {
		height: 1px;
		background: #403638;
	}

	h2 {
		margin: 0;
		color: #f1dadd;
		font-size: 16px;
	}

	.active-control {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 15px;
		padding: 14px;
		border: 1px solid #493b3e;
		border-radius: 8px;
		background: #211d1e;
	}

	.active-control div {
		display: grid;
		gap: 5px;
	}

	.active-control strong {
		font-size: 13px;
	}

	.active-control input {
		width: 19px;
		height: 19px;
		accent-color: #b76570;
		cursor: pointer;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		padding-top: 15px;
		border-top: 1px solid #403638;
	}

	button {
		width: auto;
		margin: 0;
		padding: 10px 18px;
		border-radius: 7px;
		font-size: 12px;
		font-weight: 700;
		cursor: pointer;
	}

	.back, .cancel {
		border: 1px solid #493b3e;
		background: #292426;
		color: #e8dadd;
	}

	.save {
		border: 1px solid #75434a;
		background: #512f35;
		color: #f3dadd;
	}

	.save:hover:not(:disabled) {
		background: #693840;
	}

	button:disabled {
		opacity: .5;
		cursor: default;
	}

	.error {
		padding: 12px;
		border: 1px solid #75434a;
		border-radius: 7px;
		background: #302124;
		color: #e5a0a5;
		font-size: 13px;
	}

	.success {
		margin: 0;
		color: #a5d5b3;
		font-size: 13px;
	}

	.state {
		padding: 40px;
		text-align: center;
		color: #a7979a;
	}

	@media(max-width: 600px) {
		.page { padding: 20px 14px; }
		.card { padding: 17px; }
		.header { align-items: flex-start; }
	}
</style>
