<script>
	import ImagePicker from "$lib/components/ImagePicker.svelte";

	let { course = null, busy = false, error = "", onSave = () => {} } = $props();

	const ACCESS_OPTIONS = ["OPEN", "MEMBERS", "SUBSCRIPTION"];

	let form = $state({
		slug: "", title: "", description: "", thumbnail: "",
		access: ACCESS_OPTIONS[0], price: 0, isActive: true
	});

	$effect(() => {
		form = {
			slug: course?.slug ?? "",
			title: course?.title ?? "",
			description: course?.description ?? "",
			thumbnail: course?.thumbnail ?? "",
			access: course?.access ?? ACCESS_OPTIONS[0],
			price: course?.price ?? 0,
			isActive: course?.isActive ?? true
		};
	});

	function submit(event) {
		event.preventDefault();
		if (!busy) onSave({ ...form, price: Number(form.price ?? 0) });
	}
</script>

<form id="course-form" onsubmit={submit}>
	<label>
		Course title
		<input bind:value={form.title} required/>
	</label>

	<label>
		Slug
		<input bind:value={form.slug} readonly={!!course} required/>
		<small>Permanent unique identifier.</small>
	</label>

	<label>
		Description
		<textarea bind:value={form.description} rows="4"></textarea>
	</label>

	<label>Course thumbnail</label>
	<ImagePicker value={form.thumbnail} onUse={slug => form.thumbnail = slug}/>

	<label>
		Access type
		<select bind:value={form.access}>
			{#each ACCESS_OPTIONS as access}
				<option value={access}>{access}</option>
			{/each}
		</select>
	</label>

	<label>
		Price (PKR)
		<input type="number" min="0" step="1" bind:value={form.price} required/>
	</label>

	<label class="checkbox">
		<input type="checkbox" bind:checked={form.isActive}/>
		Active Course
	</label>

	{#if error}<p class="error" role="alert">{error}</p>{/if}
</form>

<style>
	form { display:flex; flex-direction:column; gap:17px; }
	label { display:block; color:var(--text); font-size:13px; margin:0; }
	input,textarea,select {
		width:100%; margin:6px 0 0; padding:10px 12px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px; font-size:14px;
	}
	input[readonly] { opacity:.65; }
	small { color:var(--muted); font-size:11px; }
	.checkbox { display:flex; align-items:center; gap:9px; }
	.checkbox input { width:18px; height:18px; margin:0; }
	.error {
		padding:12px; color:#f2a3aa; border:1px solid #78434a;
		background:#392629; border-radius:5px; font-size:13px;
	}
</style>