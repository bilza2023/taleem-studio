
<script>
	import { config } from "$lib/config.js";

	let { homeLinks = [] } = $props();

	const accessIcons = {
		open: "🔓",
		members: "👥",
		subscription: "💳"
	};

	const statusIcons = {
		DRAFT: "📝",
		PUBLISHED: "✅",
		ARCHIVED: "🗄️"
	};

	function getFlags(card) {
		return {
			hasNarration: !!card.hasNarration,
			hasDeck: !!card.hasDeck,
			hasAudio: !!card.hasAudio
		};
	}

	// Preserve existing Play destinations.
	function getPlayHref(card) {
		switch (card.type) {
			case "ARTICLE":
				return `${config.basePath}/admin/articles?article=${encodeURIComponent(card.slug)}`;
			case "PLAYER":
				return `${config.basePath}/admin/player?lesson=${encodeURIComponent(card.slug)}`;
			case "MCQ":
				return `${config.basePath}/mcq?mcq=${encodeURIComponent(card.slug)}`;
			default:
				return "#";
		}
	}

	function getEditHref(card) {
		return `${config.basePath}/super/edit/content?course=${encodeURIComponent(card.courseSlug)}&group=${encodeURIComponent(card.groupSlug)}&slug=${encodeURIComponent(card.slug)}&role=${encodeURIComponent(card.type)}`;
	}

	function getMoveHref(card) {
		return `${config.basePath}/super/edit/move?slug=${encodeURIComponent(card.slug)}&course=${encodeURIComponent(card.courseSlug)}&group=${encodeURIComponent(card.groupSlug)}&role=${encodeURIComponent(card.type)}`;
	}

	function getCopyHref(card) {
		return `${config.basePath}/super/edit/copy?slug=${encodeURIComponent(card.slug)}&course=${encodeURIComponent(card.courseSlug)}&group=${encodeURIComponent(card.groupSlug)}`;
	}
</script>

<div class="grid">
	{#each homeLinks as card (card.slug)}
		<div class={`card ${card.type?.toLowerCase()}`}>
			{#if card.image}
				<img
					src={`${config.basePath}/content/images/${card.image}`}
					alt={card.title}
				/>
			{/if}

			<div class="content">
				{#if card.type === "PLAYER"}
					{@const f = getFlags(card)}
					<div class="status-row">
						<span class:off={!f.hasNarration} title={f.hasNarration ? "Narration ✓" : "No narration"}>📄</span>
						<span class:off={!f.hasDeck} title={f.hasDeck ? "Deck ✓" : "No deck"}>🎞️</span>
						<span class:off={!f.hasAudio} title={f.hasAudio ? "Real audio ✓" : "No real audio"}>
							{f.hasAudio ? "🔊" : "🔇"}
						</span>
						<span class="status" title={card.status}>
							{statusIcons[card.status] ?? card.status}
						</span>
					</div>
				{/if}

				<div class="field">
					<span class="label">Slug</span>
					<code
						class="slug"
						title="Click to copy"
						onclick={() => navigator.clipboard?.writeText(card.slug)}
					>{card.slug}</code>
				</div>

				<div class="field">
					<span class="label">Title</span>
					<h2>{card.title}</h2>
				</div>

				<div class="field">
					<span class="label">Group</span>
					<p>{card.groupSlug}</p>
				</div>

				{#if accessIcons[card.access?.toLowerCase()]}
					<div class="field">
						<span class="label">Access</span>
						<span class="access-icon" title={card.access}>
							{accessIcons[card.access.toLowerCase()]}
						</span>
					</div>
				{/if}
			</div>

			<div class="actions">
				<a class="action play" href={getPlayHref(card)}>
					▶ Play
				</a>
				<a class="action edit" href={getEditHref(card)}>
					✎ Edit
				</a>
				<a class="action copy" href={getCopyHref(card)}>
					▣ Copy
				</a>
				<a class="action move" href={getMoveHref(card)}>
					⇄ Move
				</a>
			</div>
		</div>
	{/each}
</div>


<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 18px;
		margin-top: 20px;
	}

	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		min-width: 0;
		color: #eee5e6;
		border: 1px solid #403638;
		border-radius: 11px;
		overflow: hidden;
		background: #292426;
		box-shadow: 0 2px 8px rgba(0,0,0,.15);
		transition: transform .15s, border-color .2s, box-shadow .2s;
	}

	.card:hover {
		transform: translateY(-2px);
		border-color: #75434a;
		background: #302729;
		box-shadow: 0 5px 15px rgba(0,0,0,.25);
	}

	/* Remove inherited content-type colours */
	.card.article,
	.card.player,
	.card.mcq {
		background: #292426;
	}

	.card img {
		display: block;
		width: calc(100% - 8px);
		height: 140px;
		object-fit: cover;
		margin: 4px;
		border-radius: 8px;
	}

	.content {
		padding: 9px 12px 10px;
		color: #eee5e6;
		flex: 1;
	}

	.status-row {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 9px;
		font-size: 1rem;
		line-height: 1;
	}

	.status-row span { cursor: default; }

	.status-row span:not(.status) {
		padding: 3px 5px;
		border-radius: 6px;
		background: rgba(125,220,138,.12);
		border: 1px solid rgba(125,220,138,.25);
	}

	.status-row span.off {
		background: transparent;
		border-color: transparent;
		opacity: .25;
		filter: grayscale(1);
	}

	.status-row .status { margin-left: auto; }

	.field {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 7px;
		font-size: .85rem;
	}

	.label {
		font-size: .7rem;
		font-weight: 600;
		color: #a7979a;
		text-transform: uppercase;
		letter-spacing: .04em;
		white-space: nowrap;
	}

	.field h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		line-height: 1.35;
		color: #f1dadd;
	}

	.field p {
		margin: 0;
		font-size: .85rem;
		color: #d5c8ca;
		font-weight: 500;
	}

	.access-icon { font-size: .95rem; }

	.slug {
		font-family: ui-monospace, monospace;
		font-size: .78rem;
		color: #e5bdc2;
		background: #382c2f;
		border: 1px solid #49383c;
		padding: 2px 6px;
		border-radius: 4px;
		overflow-wrap: anywhere;
		cursor: copy;
	}

	.slug:hover {
		background: #493438;
	}

	.actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 7px;
		padding: 8px 12px 12px;
		margin-top: auto;
	}

	.action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 34px;
		padding: 6px 10px;
		border: 1px solid #654148;
		border-radius: 6px;
		color: #eadadd;
		text-decoration: none;
		font-size: .8rem;
		font-weight: 600;
		background: #332a2d;
		transition: background .15s, border-color .15s;
	}

	.action:hover {
		background: #512f35;
		border-color: #a45c67;
		color: #fff;
	}

	.play { background: #30292b; }
	.edit { background: #30292b; }
	.copy { background: #332a2d; }
	.move { background: #332a2d; }

	@media(max-width:480px) {
		.grid {
			grid-template-columns: repeat(auto-fill,minmax(180px,1fr));
			gap: 12px;
		}
		.card img { height: 120px; }
	}


/* SUPER ADMIN — force card theme */
.grid .card,
.grid .card.article,
.grid .card.player,
.grid .card.mcq {
	background: #292426 !important;
	border: 1px solid #403638 !important;
	color: #eee5e6 !important;
}

.grid .card:hover {
	background: #332a2d !important;
	border-color: #75434a !important;
}

.grid .card .content {
	background: transparent !important;
	color: #eee5e6 !important;
}

.grid .card .field h2 {
	color: #f1dadd !important;
}

.grid .card .field p {
	color: #d5c8ca !important;
}

</style>
