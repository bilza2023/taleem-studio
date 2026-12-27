
<script>
	import { getBaseFont } from '../utils/layout.js';
	import { ContentTypes } from 'taleem-core';

	export let slide;
	export let width = 0;
	export let height = 0;
	export let currentTime = 0;
	export let theme;
	export let background = {};
	export let backgroundImageUrl = '';
export let displayMode = 'normal';

	const DELAY = 1;

	$: quote = slide.data.find(x => x.name === ContentTypes.QUOTE);
	$: author = slide.data.find(x => x.name === ContentTypes.AUTHOR);
$: baseFont = getBaseFont(width, height, displayMode);

	$: showQuote = currentTime >= 0;
	$: showAuthor = currentTime >= DELAY;
	$: backgroundColor = background?.backgroundColor ?? '#0c0f18';
	$: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section
	class="slide"
	style={`
		--base-font:${baseFont}px;
		--text:${theme.text};
		--panel:${theme.panel};
		--border:${theme.border};
		--accent:${theme.accent};
		--background-color:${backgroundColor};
	`}
>
	{#if backgroundImageUrl}
		<div
			class="background-image"
			style={`
				background-image:url("${backgroundImageUrl}");
				opacity:${backgroundOpacity};
			`}
		></div>
	{/if}

	<div class="panel">
		{#if quote}
			<blockquote class:visible={showQuote}>
				“{quote.content}”
			</blockquote>
		{/if}

		{#if author}
			<div class="author" class:visible={showAuthor}>
				{author.content}
			</div>
		{/if}
	</div>
</section>

<style>
	.slide {
		position:relative;
		width:100%;
		height:100%;
		display:flex;
		justify-content:center;
		align-items:center;
		padding:var(--base-font);
		box-sizing:border-box;
		color:var(--text);
		background:var(--background-color);
		overflow:hidden;
	}

	.background-image {
		position:absolute;
		inset:0;
		background-size:cover;
		background-position:center;
		background-repeat:no-repeat;
		pointer-events:none;
	}

	.panel {
		position:relative;
		z-index:1;
		width:min(90%,1000px);
		display:flex;
		flex-direction:column;
		gap:var(--base-font);
		padding:calc(var(--base-font)*1.5);
		/* opactiy */
		background:rgba(15,23,42,0.48); 
		border:1.5px solid rgba(96,165,250,0.65);
		border-radius:calc(var(--base-font)*.45);
		box-shadow:0 8px 32px rgba(0,0,0,.18);
		backdrop-filter:blur(3px);
		box-sizing:border-box;
	}

	blockquote {
		margin:0;
		text-align:center;
		font-size:calc(var(--base-font)*1.8);
		line-height:1.4;
		font-style:italic;
		opacity:.15;
		transition:opacity .25s ease;
	}

	blockquote.visible { opacity:1; }

	.author {
		text-align:right;
		font-size:var(--base-font);
		opacity:.15;
		transition:opacity .25s ease;
	}

	.author.visible {
		opacity:1;
		color:var(--accent);
	}
/* 
	@media(max-width:700px) {
		blockquote { font-size:calc(var(--base-font)*3.5); }
		.author { font-size:calc(var(--base-font)*2.5); }
	} */
</style>

