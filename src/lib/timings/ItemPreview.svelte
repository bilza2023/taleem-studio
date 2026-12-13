
<!-- src/lib/timings/ItemPreview.svelte -->
<script>
	import katex from "katex";
	import "katex/dist/katex.min.css";

	let { slide, index } = $props();

	const IMG_BASE = "/content/images/";
	const item = $derived(index === null ? null : slide.data[index]);
	let broken = $state(false);

	function src(name) {
		return /^(\/|https?:)/.test(name) ? name : IMG_BASE + name;
	}

	function math(tex) {
		try {
			return katex.renderToString(tex ?? "", { throwOnError: false });
		} catch {
			return tex;
		}
	}
</script>

{#if index === null}
	{#if Array.isArray(slide.data) && slide.data.length && Array.isArray(slide.data[0])}
		<table class="mini">
			{#each slide.data as row, r}
				<tr>
					{#each row as cell}
						{#if r === 0}<th>{cell}</th>{:else}<td>{cell}</td>{/if}
					{/each}
				</tr>
			{/each}
		</table>
	{:else}
		<span class="muted">(whole slide)</span>
	{/if}

{:else if slide.type === "eq" && item.name === "math"}
	<!-- EQ: expression and its narration side-panel content -->
	<div class="eq-preview">
		<div class="eq-math">
			<span class="label">MATH</span>
			<span class="math">{@html math(item.content)}</span>
		</div>

		{#if Array.isArray(item.spItems) && item.spItems.length}
			<div class="eq-side-panel">
				<div class="side-heading">NARRATION / SIDE PANEL</div>
				{#each item.spItems as sideItem, i}
					<div class="side-item">
						{#if sideItem.name === "math"}
							<span class="side-math">{@html math(sideItem.content)}</span>
						{:else}
							<span>{sideItem.content}</span>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>

{:else if item.name === "image"}
	{#if broken || !item.content}
		<span class="muted">🖼 {item.content || "(no image)"}</span>
	{:else}
		<img src={src(item.content)} alt={item.content} onerror={() => (broken = true)} />
	{/if}

{:else if item.name === "item" && item.content?.icon !== undefined}
	<div class="icon-preview">
		<span class="icon">{item.content.icon}</span>
		{#if item.content.text}
			<span>{item.content.text}</span>
		{/if}
	</div>

{:else if item.name === "item" && item.content?.image}
	<div class="image-preview">
		{#if broken}
			<span class="muted">🖼 {item.content.image}</span>
		{:else}
			<img src={src(item.content.image)} alt={item.content.caption || "Gallery image"} onerror={() => (broken = true)} />
		{/if}
		{#if item.content.caption}
			<span>{item.content.caption}</span>
		{/if}
	</div>

{:else if item.name === "progress"}
	<div class="progress-preview">
		<strong>{item.content?.label || "Progress"}</strong>
		<span>{Math.max(0, Math.min(100, Number(item.content?.value) || 0))}%</span>
	</div>

{:else if item.name === "icon"}
	<div class="icon-preview">
		<span class="icon">{item.content?.icon}</span>
		{#if item.content?.caption}
			<span>{item.content.caption}</span>
		{/if}
	</div>

{:else if item.name === "card"}
	<span>{item.icon} {item.label}</span>

{:else if item.name === "bar"}
	<span>▮ {item.label}: {item.value}</span>

{:else if item.name === "line" && item.type === "math"}
	<span class="math">{@html math(item.content)}</span>

{:else if item.name === "line"}
	<span class:heading={item.type === "heading"}>{item.content}</span>

{:else if typeof item.content === "string" || typeof item.content === "number"}
	<span class="label">{item.name}</span>
	<span class:heading={item.name === "title" || item.name === "heading"}>{item.content}</span>

{:else}
	<span class="label">{item.name}</span>
	<span class="muted">(unsupported preview)</span>
{/if}

<style>
	img {
		display: block;
		width: 100%;
		max-height: 60vh;
		object-fit: contain;
		object-position: left;
		border-radius: 6px;
		background: #fff1;
	}

	.heading { font-weight: 600; }

	.label {
		margin-right: 0.5rem;
		font-size: 0.7rem;
		text-transform: uppercase;
		color: #6b7280;
	}

	.muted { color: #6b7280; }
	.math { font-size: 1.05rem; }

	.eq-preview {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		width: 100%;
	}

	.eq-math {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.eq-math .math {
		font-size: 1.15rem;
	}

	.eq-side-panel {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.7rem 0.9rem;
		border-left: 3px solid #64748b;
		border-radius: 3px;
		background: #ffffff08;
		color: #b9c2d0;
		font-size: 0.85rem;
		line-height: 1.5;
	}

	.side-heading {
		font-size: 0.65rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: #8492a6;
		margin-bottom: 0.2rem;
	}

	.side-item {
		padding: 0.1rem 0;
	}

	.side-math {
		font-size: 1rem;
	}

	.icon-preview {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		min-width: 0;
	}

	.icon {
		font-size: 1.6rem;
		flex-shrink: 0;
	}

	.image-preview {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		min-width: 0;
	}

	.image-preview img {
		width: 90px;
		height: 55px;
		object-fit: contain;
		flex-shrink: 0;
	}

	.progress-preview {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.mini {
		border-collapse: collapse;
		font-size: 0.8rem;
	}

	.mini th, .mini td {
		border: 1px solid #374151;
		padding: 2px 8px;
	}
</style>
