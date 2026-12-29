<script>
	import ImagePicker from "$lib/components/ImagePicker.svelte";
	import Tags from "$lib/components/Tags.svelte";
	import tagsList from "$lib/utils/tags-list.json";

	let {
		deck = null, courseSlug = "", courseTitle = "",
		groups = [], selectedGroup = "", busy = false,
		error = "", onSave = () => {}
	} = $props();

	let slugTouched = $state(false);
	let form = $state({
		slug: "", title: "", groupSlug: "", description: "",
		thumbnail: "", tags: [], sortOrder: 0, allowCommunication: true
	});

	$effect(() => {
		form = {
			slug: deck?.slug ?? "",
			title: deck?.title ?? "",
			groupSlug: deck?.groupSlug ?? (selectedGroup || groups[0]?.slug || ""),
			description: deck?.description ?? "",
			thumbnail: deck?.thumbnail ?? "",
			tags: [...(deck?.tags ?? [])],
			sortOrder: deck?.sortOrder ?? 0,
			allowCommunication: deck?.allowCommunication ?? true
		};
		slugTouched = !!deck;
	});

	function suggestSlug(title) {
		if (deck || slugTouched) return;
		form.slug = title.toLowerCase().trim()
			.replace(/[^a-z0-9.\s-]/g, "")
			.replace(/[\s_]+/g, "-")
			.replace(/-+/g, "-")
			.replace(/^-|-$/g, "");
	}

	function submit(e) {
		e.preventDefault();
		if (busy) return;

		if (!deck) {
			onSave({ slug: form.slug, title: form.title, courseSlug, groupSlug: form.groupSlug });
		} else {
			onSave({
				title: form.title, description: form.description,
				thumbnail: form.thumbnail, tags: [...form.tags],
				sortOrder: Number(form.sortOrder ?? 0),
				allowCommunication: form.allowCommunication
			});
		}
	}
</script>

<form id="deck-form" onsubmit={submit}>
	<label>Course<input value={courseTitle || courseSlug} readonly/></label>

	<label>
		Group
		<select bind:value={form.groupSlug} disabled={!!deck} required>
			<option value="" disabled>Select Group</option>
			{#each groups as group}
				<option value={group.slug}>{group.title}</option>
			{/each}
		</select>
	</label>

	<label>
		Deck title
		<input bind:value={form.title} required oninput={e => suggestSlug(e.currentTarget.value)}/>
	</label>

	<label>
		Slug
		<input bind:value={form.slug} readonly={!!deck}
			oninput={() => slugTouched = true} required/>
	</label>

	{#if deck}
		<label>Description<textarea bind:value={form.description} rows="4"></textarea></label>
		<label>Thumbnail</label>
		<ImagePicker value={form.thumbnail} onUse={slug => form.thumbnail = slug}/>

		<label>Tags</label>
		<Tags available={tagsList} tags={form.tags} onChange={next => form.tags = next}/>

		<label>Sort order<input type="number" step="1" bind:value={form.sortOrder}/></label>
		<label class="checkbox">
			<input type="checkbox" bind:checked={form.allowCommunication}/>
			Allow rating
		</label>
	{:else}
		<small>Creates a syllabus entry. Content is developed in Production.</small>
	{/if}

	{#if error}<p class="error" role="alert">{error}</p>{/if}
</form>

<style>
	form { display:flex; flex-direction:column; gap:16px; }
	label { color:var(--text); font-size:13px; margin:0; }
	input,textarea,select {
		width:100%; margin:6px 0 0; padding:10px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px;
	}
	input[readonly],select:disabled { opacity:.65; }
	.checkbox { display:flex; align-items:center; gap:9px; }
	.checkbox input { width:18px; height:18px; margin:0; }
	small { color:var(--muted); }
	.error { color:#f2a3aa; font-size:13px; }
</style>