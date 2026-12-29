<script>
	let { courses = [], value = "", disabled = false, onSelect = () => {} } = $props();
	let selected = $derived(courses.find(c => c.slug === value));
</script>

<div class="selector">
	<label for="course">Course</label>
	<select id="course" {value} {disabled} onchange={e => onSelect(e.currentTarget.value)}>
		<option value="" disabled>Select Course</option>
		{#each courses as course (course.slug)}
			<option value={course.slug}>{course.title}</option>
		{/each}
	</select>
	{#if selected?.access}
		<span class="access">{selected.access}</span>
	{/if}
</div>

<style>
	.selector { display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
	label { margin:0; font-weight:600; }
	select {
		width:auto; min-width:280px; max-width:100%; margin:0;
		padding:10px 14px; background:var(--surface);
		border:1px solid var(--border); color:var(--text);
		border-radius:6px;
	}
	.access {
		background:var(--accent); color:white;
		padding:5px 10px; border-radius:5px; font-size:11px;
	}
</style>