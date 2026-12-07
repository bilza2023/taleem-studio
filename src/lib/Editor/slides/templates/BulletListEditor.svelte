
<script>
	import EditableField from "../components/EditableField.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	$: heading = slide.data.find(item => item.name === ContentType.HEADING);
	$: bullets = slide.data.filter(item => item.name === ContentType.BULLET);

	function addBullet() {
		slide.data = [...slide.data, { name: ContentType.BULLET, content: "", showAt: 0 }];
	}

	function deleteBullet(bullet) {
		if (bullets.length <= 1) return;
		slide.data = slide.data.filter(item => item !== bullet);
	}
</script>

{#if heading}
	<EditableField label="Heading" object={heading} property="content" multiline={false} {runningTime}/>
{/if}

{#each bullets as bullet, i}
	<div class="bullet-row">
		<div class="bullet-field">
			<EditableField label={`Bullet ${i + 1}`} object={bullet} property="content" multiline={false} {runningTime}/>
		</div>
		<button type="button" on:click={() => deleteBullet(bullet)} disabled={bullets.length <= 1}>✖</button>
	</div>
{/each}

<button type="button" on:click={addBullet}>+ Add Bullet</button>

<style>
	.bullet-row { display:flex; gap:8px; align-items:flex-start; margin-bottom:8px; }
	.bullet-field { flex:1; min-width:0; }
	button { cursor:pointer; }
</style>
