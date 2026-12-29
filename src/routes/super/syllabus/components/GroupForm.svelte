<script>
	import ImagePicker from "$lib/components/ImagePicker.svelte";

	let {
		group = null, courseSlug = "", courseTitle = "",
		busy = false, error = "", onSave = () => {}
	} = $props();

	let form = $state({ slug: "", title: "", description: "", thumbnail: "" });

	$effect(() => {
		form = {
			slug: group?.slug ?? "",
			title: group?.title ?? "",
			description: group?.description ?? "",
			thumbnail: group?.thumbnail ?? ""
		};
	});

	function submit(e) {
		e.preventDefault();
		if (busy) return;
		const { slug, ...changes } = form;
		onSave(group ? changes : { courseSlug, slug, ...changes });
	}
</script>

<form id="group-form" onsubmit={submit}>
	<label>Course<input value={courseTitle || courseSlug} readonly/></label>
	<label>Group title<input bind:value={form.title} required/></label>
	<label>Slug<input bind:value={form.slug} readonly={!!group} required/></label>
	<label>Description<textarea bind:value={form.description} rows="3"></textarea></label>
	<label>Thumbnail</label>
	<ImagePicker value={form.thumbnail} onUse={slug => form.thumbnail = slug}/>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
</form>

<style>
	form { display:flex; flex-direction:column; gap:16px; }
	label { color:var(--text); font-size:13px; margin:0; }
	input,textarea {
		width:100%; margin:6px 0 0; padding:10px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px;
	}
	input[readonly] { opacity:.65; }
	.error { color:#f2a3aa; font-size:13px; }
</style>