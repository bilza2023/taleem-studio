<script>
	let {
		mode = "move", deck = null, courses = [], groups = [],
		busy = false, loadingGroups = false, error = "",
		onCourseChange = () => {}, onSave = () => {}
	} = $props();

	let courseSlug = $state("");
	let groupSlug = $state("");
	let newSlug = $state("");
	let localError = $state("");

	$effect(() => {
		courseSlug = deck?.courseSlug ?? "";
		groupSlug = deck?.groupSlug ?? "";
		newSlug = "";
		localError = "";
	});

	function changeCourse(value) {
		courseSlug = value;
		groupSlug = "";
		onCourseChange(value);
	}

	function submit(e) {
		e.preventDefault();
		localError = "";
		if (busy || loadingGroups) return;

		if (mode === "move" && courseSlug === deck?.courseSlug && groupSlug === deck?.groupSlug) {
			localError = "Select a different destination.";
			return;
		}

		if (mode === "copy" && (!newSlug.trim() || newSlug.trim() === deck?.slug)) {
			localError = "Enter a new unique slug.";
			return;
		}

		onSave({
			courseSlug, groupSlug,
			...(mode === "copy" ? { slug: newSlug.trim() } : {})
		});
	}
</script>

<form id="deck-transfer-form" onsubmit={submit}>
	<div class="source">
		<strong>{deck?.title}</strong>
		<small>{deck?.slug}</small>
	</div>

	<label>
		Destination Course
		<select value={courseSlug} onchange={e => changeCourse(e.currentTarget.value)} required>
			{#each courses as course}
				<option value={course.slug}>{course.title}</option>
			{/each}
		</select>
	</label>

	<label>
		Destination Group
		<select bind:value={groupSlug} disabled={loadingGroups} required>
			<option value="" disabled>{loadingGroups ? "Loading Groups..." : "Select Group"}</option>
			{#each groups as group}
				<option value={group.slug}>{group.title}</option>
			{/each}
		</select>
	</label>

	{#if mode === "copy"}
		<label>New slug<input bind:value={newSlug} required/></label>
	{/if}

	{#if error || localError}<p class="error" role="alert">{error || localError}</p>{/if}
</form>

<style>
	form { display:flex; flex-direction:column; gap:16px; }
	.source {
		display:flex; flex-direction:column; gap:6px; padding:14px;
		background:var(--surface); border:1px solid var(--border); border-radius:6px;
	}
	small { color:var(--muted); }
	label { margin:0; color:var(--text); font-size:13px; }
	select,input {
		width:100%; margin:6px 0 0; padding:10px;
		background:var(--surface); color:var(--text);
		border:1px solid var(--border); border-radius:5px;
	}
	.error { color:#f2a3aa; font-size:13px; }
</style>