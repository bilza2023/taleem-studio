
<script>
	import EditableField from "../components/EditableField.svelte";
	import { ContentType } from "$lib/taleem-player/enums";

	export let slide;
	export let runningTime;

	$: quoteItem = slide.data.find(item => item.name === ContentType.QUOTE);
	$: authorItem = slide.data.find(item => item.name === ContentType.AUTHOR);
</script>

{#if quoteItem}
	<EditableField label="Quote" object={quoteItem} property="content" multiline={true} {runningTime}/>
{/if}

{#if authorItem}
	<EditableField label="Author" object={authorItem} property="content" multiline={false} {runningTime}/>
{/if}